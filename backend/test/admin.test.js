import { after, before, beforeEach, mock, test } from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import { S3Client } from '@aws-sdk/client-s3'
import sharp from 'sharp'
import Product from '../src/models/Product.js'
import StockLog from '../src/models/StockLog.js'
import StaffUser from '../src/models/StaffUser.js'
import { ADDRESS, call, product, startTestServer } from './helpers.js'

let srv
let token
let seq = 0

// Image uploads go to S3. The tests catch every S3 call here instead, so running
// them never puts files in the real bucket, and they can check what would be sent.
process.env.AWS_S3_BUCKET ||= 'test-bucket'
process.env.AWS_REGION ||= 'ap-south-1'
const s3Sends = []
mock.method(S3Client.prototype, 'send', async command => { s3Sends.push(command.input); return {} })
beforeEach(() => { s3Sends.length = 0 })

before(async () => {
  srv = await startTestServer('bubu_test_admin')
  await StaffUser.create({
    email: 'admin@test.local',
    passwordHash: await bcrypt.hash('AdminPass123', 10),
    name: 'Admin',
    role: 'admin',
  })
  const login = await call(srv.base, '/api/admin/login', {
    method: 'POST',
    body: { email: 'admin@test.local', password: 'AdminPass123' },
  })
  token = login.body.token
})
after(async () => { await srv.close() })

const sell = (slug, qty) => call(srv.base, '/api/orders', {
  method: 'POST',
  headers: { 'Idempotency-Key': `admin-test-${++seq}` },
  body: { items: [{ slug, packKey: '1', qty }], address: ADDRESS, email: 'admin-test@example.com' },
})

function csvForm(text, snapshots) {
  const form = new FormData()
  form.append('file', new Blob([text], { type: 'text/csv' }), 'products.csv')
  if (snapshots) form.append('stockSnapshots', JSON.stringify(snapshots))
  return form
}

async function importCsv(text, { snapshots, write = false } = {}) {
  const res = await fetch(`${srv.base}/api/admin/products/import${write ? '?write=true' : ''}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: csvForm(text, snapshots),
  })
  const body = await res.json()
  return { status: res.status, body }
}

test('a product edit cannot overwrite stock sold after the form loaded', async () => {
  const created = await Product.create(product('stale-edit', { stock: 12 }))
  const loaded = await call(srv.base, `/api/admin/products/${created._id}`, { token })
  assert.equal(loaded.body.stock, 12)
  assert.ok(loaded.body.updatedAt)

  assert.equal((await sell('stale-edit', 2)).status, 201)

  const res = await call(srv.base, `/api/admin/products/${created._id}`, {
    method: 'PUT',
    token,
    body: { stock: 12, stockUpdatedAt: loaded.body.updatedAt, flavour: 'Mango' },
  })

  assert.equal(res.status, 409)
  assert.equal(res.body.details.stock, 10)
  const stored = await Product.findById(created._id)
  assert.equal(stored.stock, 10)
  assert.equal(stored.flavour, '')
  assert.equal(await StockLog.countDocuments({ productId: created._id, reason: 'admin edit' }), 0)
})

test('a product edit with the current timestamp saves stock and logs it', async () => {
  const created = await Product.create(product('fresh-edit', { stock: 8 }))
  const loaded = await call(srv.base, `/api/admin/products/${created._id}`, { token })

  const res = await call(srv.base, `/api/admin/products/${created._id}`, {
    method: 'PUT',
    token,
    body: { stock: 20, stockUpdatedAt: loaded.body.updatedAt, flavour: 'Mango' },
  })

  assert.equal(res.status, 200)
  assert.equal(res.body.stock, 20)
  assert.equal(res.body.flavour, 'Mango')
  const log = await StockLog.findOne({ productId: created._id, reason: 'admin edit' })
  assert.equal(log.change, 12)
  assert.equal(log.previousStock, 8)
  assert.equal(log.newStock, 20)
})

test('an edit that does not send stock still saves other fields after a sale', async () => {
  const created = await Product.create(product('name-only', { stock: 5 }))
  assert.equal((await sell('name-only', 1)).status, 201)

  const res = await call(srv.base, `/api/admin/products/${created._id}`, {
    method: 'PUT',
    token,
    body: { flavour: 'Berry' },
  })

  assert.equal(res.status, 200)
  assert.equal(res.body.flavour, 'Berry')
  assert.equal((await Product.findById(created._id)).stock, 4)
})

test('a CSV import cannot overwrite stock sold after the preview', async () => {
  const created = await Product.create(product('csv-stale', { stock: 5 }))
  const csv = 'slug,stock\ncsv-stale,99\n'

  const preview = await importCsv(csv)
  assert.equal(preview.status, 200)
  assert.ok(preview.body.stockSnapshots['csv-stale'])

  assert.equal((await sell('csv-stale', 1)).status, 201)

  const stale = await importCsv(csv, { snapshots: preview.body.stockSnapshots, write: true })
  assert.equal(stale.status, 409)
  assert.equal((await Product.findById(created._id)).stock, 4)

  const fresh = await importCsv(csv)
  const written = await importCsv(csv, { snapshots: fresh.body.stockSnapshots, write: true })
  assert.equal(written.status, 200)
  assert.equal(written.body.written, 1)
  assert.equal((await Product.findById(created._id)).stock, 99)
  const log = await StockLog.findOne({ productId: created._id, reason: 'import' })
  assert.equal(log.previousStock, 4)
  assert.equal(log.newStock, 99)
})

test('a CSV import refuses stock changes without a preview', async () => {
  await Product.create(product('csv-nopreview', { stock: 6 }))
  const res = await importCsv('slug,stock\ncsv-nopreview,50\n', { write: true })
  assert.equal(res.status, 409)
  assert.equal((await Product.findOne({ slug: 'csv-nopreview' })).stock, 6)
})

test('image upload takes the extension from the bytes, not the filename', async () => {
  const fake = new FormData()
  fake.append('image', new Blob([Buffer.from('<html>hello</html>')], { type: 'image/png' }), 'payload.png')
  const rejected = await fetch(`${srv.base}/api/admin/products/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: fake,
  })
  assert.equal(rejected.status, 400)
  assert.equal(s3Sends.length, 0, 'a fake image must never reach S3')

  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.alloc(32),
  ])
  const form = new FormData()
  form.append('image', new Blob([png], { type: 'image/png' }), 'payload.html')
  const ok = await fetch(`${srv.base}/api/admin/products/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })
  assert.equal(ok.status, 201)
  const { url } = await ok.json()
  assert.match(url, /^https:\/\/.+\.amazonaws\.com\/products\/[a-z0-9-]+\.png$/)

  assert.equal(s3Sends.length, 1)
  assert.match(s3Sends[0].Key, /^products\/[a-z0-9-]+\.png$/)
  assert.equal(s3Sends[0].ContentType, 'image/png')
  assert.deepEqual(Buffer.from(s3Sends[0].Body).subarray(0, 8), png.subarray(0, 8))
  assert.ok(url.endsWith(s3Sends[0].Key))
})

test('a jpeg keeps a jpg extension even when uploaded as .txt', async () => {
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(24)])
  const form = new FormData()
  form.append('image', new Blob([jpeg], { type: 'image/jpeg' }), 'photo.txt')
  const res = await fetch(`${srv.base}/api/admin/products/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })
  assert.equal(res.status, 201)
  const { url } = await res.json()
  assert.match(url, /\.jpg$/)
  assert.match(s3Sends[0].Key, /\.jpg$/)
  assert.equal(s3Sends[0].ContentType, 'image/jpeg')
})

// The photos above are only a file header, so no WebP copy can be made from
// them: the upload still works and shows the original. Real photos below.
async function uploadPhoto(buffer, mime, filename) {
  const form = new FormData()
  form.append('image', new Blob([buffer], { type: mime }), filename)
  const res = await fetch(`${srv.base}/api/admin/products/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })
  assert.equal(res.status, 201)
  return (await res.json()).url
}

const isWebp = body => {
  const b = Buffer.from(body)
  return b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP'
}

for (const [label, mime, ext, encode] of [
  ['png', 'image/png', '.png', img => img.png()],
  ['jpeg', 'image/jpeg', '.jpg', img => img.jpeg()],
]) {
  test(`a real ${label} photo is kept as uploaded and its WebP copy is the link returned`, async () => {
    const photo = await encode(sharp({ create: { width: 40, height: 30, channels: 3, background: '#ff8800' } })).toBuffer()
    const url = await uploadPhoto(photo, mime, `snack${ext}`)

    assert.equal(s3Sends.length, 2)
    const [original, copy] = s3Sends
    const name = original.Key.match(/^products\/([a-z0-9-]+)\.(png|jpg)$/)?.[1]
    assert.ok(name, `original key ${original.Key}`)
    assert.ok(original.Key.endsWith(ext))
    assert.equal(original.ContentType, mime)
    assert.ok(Buffer.from(original.Body).equals(photo), 'the original is saved unchanged')

    assert.equal(copy.Key, `products/webp/${name}.webp`)
    assert.equal(copy.ContentType, 'image/webp')
    assert.equal(copy.CacheControl, 'public, max-age=31536000, immutable')
    assert.ok(isWebp(copy.Body))
    assert.match(url, /^https:\/\/.+\.amazonaws\.com\/products\/webp\/[a-z0-9-]+\.webp$/)
    assert.ok(url.endsWith(copy.Key))
  })
}

test('a WebP photo is saved once, as it is', async () => {
  const photo = await sharp({ create: { width: 20, height: 20, channels: 3, background: '#00aa55' } }).webp().toBuffer()
  const url = await uploadPhoto(photo, 'image/webp', 'snack.webp')
  assert.equal(s3Sends.length, 1)
  assert.match(s3Sends[0].Key, /^products\/[a-z0-9-]+\.webp$/)
  assert.ok(url.endsWith(s3Sends[0].Key))
})

test('the admin product list is paged and every product appears exactly once', async () => {
  for (const n of [1, 2, 3]) await Product.create(product(`paged-${n}`))
  const total = await Product.countDocuments()
  const limit = 2
  const pages = Math.ceil(total / limit)

  const first = await call(srv.base, `/api/admin/products?page=1&limit=${limit}`, { token })
  assert.equal(first.status, 200)
  assert.equal(first.body.total, total)
  assert.equal(first.body.pages, pages)
  assert.equal(first.body.page, 1)
  assert.equal(first.body.items.length, limit)

  const seen = []
  for (let page = 1; page <= pages; page++) {
    const res = await call(srv.base, `/api/admin/products?page=${page}&limit=${limit}`, { token })
    seen.push(...res.body.items.map(p => p._id))
  }
  assert.equal(seen.length, total)
  assert.equal(new Set(seen).size, total)

  const past = await call(srv.base, `/api/admin/products?page=999&limit=${limit}`, { token })
  assert.equal(past.body.page, pages)
  assert.ok(past.body.items.length > 0)

  const junk = await call(srv.base, '/api/admin/products?page=abc&limit=-5', { token })
  assert.equal(junk.status, 200)
  assert.equal(junk.body.page, 1)
  assert.equal(junk.body.limit, 20)
})
