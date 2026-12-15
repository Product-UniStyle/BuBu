import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import StaffUser from '../src/models/StaffUser.js'
import { ADDRESS, call, product, startTestServer } from './helpers.js'
import Product from '../src/models/Product.js'
import StockLog from '../src/models/StockLog.js'
import Order from '../src/models/Order.js'

let srv

before(async () => { srv = await startTestServer('bubu_test_access') })
after(async () => { await srv.close() })

const register = (email, firstName) => call(srv.base, '/api/auth/register', {
  method: 'POST',
  body: { email, password: 'Password123', firstName },
})

test('one customer cannot read another customer data', async () => {
  const a = await register('buyer-a@example.com', 'Amina')
  const b = await register('buyer-b@example.com', 'Bilal')
  assert.equal(a.status, 201)
  assert.equal(b.status, 201)

  await Product.create(product('shared-snack', { stock: 5 }))
  const order = await call(srv.base, '/api/orders', {
    method: 'POST',
    token: a.body.token,
    headers: { 'Idempotency-Key': 'iso-1' },
    body: { items: [{ slug: 'shared-snack', packKey: '1', qty: 1 }], address: ADDRESS },
  })
  assert.equal(order.status, 201)
  assert.equal(order.body.email, 'buyer-a@example.com')

  const mine = await call(srv.base, '/api/account/orders', { token: a.body.token })
  assert.equal(mine.status, 200)
  assert.equal(mine.body.length, 1)

  const theirs = await call(srv.base, '/api/account/orders', { token: b.body.token })
  assert.equal(theirs.status, 200)
  assert.deepEqual(theirs.body, [])

  const me = await call(srv.base, '/api/auth/me', { token: b.body.token })
  assert.equal(me.body.user.email, 'buyer-b@example.com')

  const noToken = await call(srv.base, '/api/account/orders')
  assert.equal(noToken.status, 401)
})

test('guest order lookup needs the order number and the matching email', async () => {
  const order = await call(srv.base, '/api/orders', {
    method: 'POST',
    headers: { 'Idempotency-Key': 'guest-1' },
    body: { items: [{ slug: 'shared-snack', packKey: '1', qty: 1 }], address: ADDRESS, email: 'guest@example.com' },
  })
  assert.equal(order.status, 201)

  const wrong = await call(srv.base, `/api/orders/lookup?no=${order.body.orderNo}&email=someone@example.com`)
  assert.equal(wrong.status, 404)

  const right = await call(srv.base, `/api/orders/lookup?no=${order.body.orderNo}&email=guest@example.com`)
  assert.equal(right.status, 200)
  assert.equal(right.body.orderNo, order.body.orderNo)
})

test('an editor can work products but not admin-only endpoints', async () => {
  await StaffUser.create({
    email: 'editor@test.local',
    passwordHash: await bcrypt.hash('EditorPass123', 10),
    name: 'Editor',
    role: 'editor',
  })

  const login = await call(srv.base, '/api/admin/login', {
    method: 'POST',
    body: { email: 'editor@test.local', password: 'EditorPass123' },
  })
  assert.equal(login.status, 200)
  const token = login.body.token

  assert.equal((await call(srv.base, '/api/admin/products', { token })).status, 200)
  assert.equal((await call(srv.base, '/api/admin/inventory', { token })).status, 200)
  assert.equal((await call(srv.base, '/api/admin/coupons', { token })).status, 403)
  assert.equal((await call(srv.base, '/api/admin/staff', { token })).status, 403)

  const couponCreate = await call(srv.base, '/api/admin/coupons', {
    method: 'POST', token, body: { code: 'NOPE10', percent: 10 },
  })
  assert.equal(couponCreate.status, 403)

  const refund = await call(srv.base, '/api/admin/orders/000000000000000000000000/status', {
    method: 'PATCH', token, body: { status: 'refunded' },
  })
  assert.equal(refund.status, 403)
})

test('an editor can delete a product that has stock history but no orders', async () => {
  await StaffUser.create({
    email: 'editor-delete@test.local',
    passwordHash: await bcrypt.hash('EditorPass123', 10),
    name: 'Editor',
    role: 'editor',
  })
  const login = await call(srv.base, '/api/admin/login', {
    method: 'POST',
    body: { email: 'editor-delete@test.local', password: 'EditorPass123' },
  })
  const token = login.body.token

  // Like every imported product, it has a stock history entry.
  const fresh = await Product.create(product('editor-deletes-me', { stock: 5 }))
  await StockLog.create({ productId: fresh._id, change: 5, previousStock: 0, newStock: 5, reason: 'import' })
  const res = await call(srv.base, `/api/admin/products/${fresh._id}`, { method: 'DELETE', token })
  assert.equal(res.status, 204)
  assert.equal(await Product.exists({ _id: fresh._id }), null)
  assert.equal(await StockLog.countDocuments({ productId: fresh._id }), 1, 'stock history is kept')

  // A product someone has ordered stays: deleting it is refused with a clear message.
  const ordered = await Product.create(product('editor-cannot-delete', { stock: 5 }))
  await Order.collection.insertOne({ items: [{ productId: ordered._id, quantity: 1 }], createdAt: new Date() })
  const refused = await call(srv.base, `/api/admin/products/${ordered._id}`, { method: 'DELETE', token })
  assert.equal(refused.status, 409)
  assert.match(refused.body.error, /ordered/)
  assert.ok(await Product.exists({ _id: ordered._id }))
})

test('a customer token cannot open admin endpoints', async () => {
  const a = await call(srv.base, '/api/auth/login', {
    method: 'POST',
    body: { email: 'buyer-a@example.com', password: 'Password123' },
  })
  const res = await call(srv.base, '/api/admin/products', { token: a.body.token })
  assert.equal(res.status, 401)
})
