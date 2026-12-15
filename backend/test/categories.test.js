import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcryptjs'
import Category from '../src/models/Category.js'
import StaffUser from '../src/models/StaffUser.js'
import { call, product, startTestServer } from './helpers.js'
let srv, token
before(async () => {
  srv = await startTestServer('bubu_test_categories')
  await StaffUser.create({ email: 'ed@test.local', passwordHash: await bcrypt.hash('EditorPass123', 10), name: 'Ed', role: 'editor' })
  token = (await call(srv.base, '/api/admin/login', { method: 'POST', body: { email: 'ed@test.local', password: 'EditorPass123' } })).body.token
})
after(async () => { await srv.close() })

test('saving a product with a new category adds it to the list', async () => {
  const body = { ...product('puff-1', { category: 'Veggie Puff' }) }
  delete body.stock
  const res = await call(srv.base, '/api/admin/products', { method: 'POST', token, body })
  assert.equal(res.status, 201, JSON.stringify(res.body))
  assert.equal(res.body.category, 'veggie-puff')
  const cat = await Category.findOne({ key: 'veggie-puff' }).lean()
  assert.equal(cat.name.en, 'Veggie Puff')
})

test('admin list shows product counts; edits change names but never the code', async () => {
  const list = await call(srv.base, '/api/admin/categories', { token })
  const puff = list.body.find(c => c.key === 'veggie-puff')
  assert.equal(puff.products, 1)
  const res = await call(srv.base, `/api/admin/categories/${puff._id}`, {
    method: 'PUT', token, body: { name: { en: 'Crunchy Veggie Puffs', ar: 'نفخات' }, color: '#ff0000', key: 'hacked' },
  })
  assert.equal(res.status, 200, JSON.stringify(res.body))
  assert.equal(res.body.key, 'veggie-puff')
  assert.equal(res.body.name.en, 'Crunchy Veggie Puffs')
  const bad = await call(srv.base, `/api/admin/categories/${puff._id}`, { method: 'PUT', token, body: { color: 'red' } })
  assert.equal(bad.status, 400)
})

test('new category from the admin page; duplicates are refused; hidden ones leave the public list', async () => {
  const made = await call(srv.base, '/api/admin/categories', { method: 'POST', token, body: { name: { en: 'Dried Fruits' } } })
  assert.equal(made.status, 201)
  assert.equal(made.body.key, 'dried-fruits')
  const again = await call(srv.base, '/api/admin/categories', { method: 'POST', token, body: { name: { en: 'dried fruits' } } })
  assert.equal(again.status, 409)
  await call(srv.base, `/api/admin/categories/${made.body._id}`, { method: 'PUT', token, body: { active: false } })
  const pub = await call(srv.base, '/api/categories')
  assert.equal(pub.status, 200)
  assert.ok(pub.body.some(c => c.key === 'veggie-puff'))
  assert.ok(!pub.body.some(c => c.key === 'dried-fruits'))
})
