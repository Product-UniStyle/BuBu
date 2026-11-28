import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import Product from '../src/models/Product.js'
import Order from '../src/models/Order.js'
import StockLog from '../src/models/StockLog.js'
import Coupon from '../src/models/Coupon.js'
import { ADDRESS, call, product, startTestServer } from './helpers.js'

let srv

before(async () => { srv = await startTestServer('bubu_test_orders') })
after(async () => { await srv.close() })

test('two buyers cannot take the last item', async () => {
  const created = await Product.create(product('last-one', { stock: 1 }))
  const body = { items: [{ slug: 'last-one', packKey: '1', qty: 1 }], address: ADDRESS, email: 'buyer-a@example.com' }

  const [first, second] = await Promise.all([
    call(srv.base, '/api/orders', { method: 'POST', body, headers: { 'Idempotency-Key': 'race-a' } }),
    call(srv.base, '/api/orders', {
      method: 'POST',
      body: { ...body, email: 'buyer-b@example.com' },
      headers: { 'Idempotency-Key': 'race-b' },
    }),
  ])

  assert.deepEqual([first.status, second.status].sort((a, b) => a - b), [201, 409])
  assert.equal((await Product.findById(created._id)).stock, 0)
  assert.equal(await Order.countDocuments({ 'items.slug': 'last-one' }), 1)
})

test('a changed client price has no effect', async () => {
  await Product.create(product('priced', { stock: 5 }))
  const res = await call(srv.base, '/api/orders', {
    method: 'POST',
    headers: { 'Idempotency-Key': 'price-1' },
    body: {
      items: [{ slug: 'priced', packKey: '1', qty: 2, unitPriceFils: 1, price: 1, lineFils: 2 }],
      address: ADDRESS,
      email: 'price@example.com',
    },
  })

  assert.equal(res.status, 201)
  assert.equal(res.body.items[0].unitPriceFils, 900)
  assert.equal(res.body.subtotalFils, 1800)
  assert.equal(res.body.shippingFils, 1500)
  assert.equal(res.body.codFeeFils, 500)
  assert.equal(res.body.totalFils, 3800)
})

test('submitting twice with one key creates one order', async () => {
  await Product.create(product('idem', { stock: 5 }))
  const body = { items: [{ slug: 'idem', packKey: '1', qty: 1 }], address: ADDRESS, email: 'idem@example.com' }

  const first = await call(srv.base, '/api/orders', { method: 'POST', body, headers: { 'Idempotency-Key': 'same-key' } })
  const second = await call(srv.base, '/api/orders', { method: 'POST', body, headers: { 'Idempotency-Key': 'same-key' } })

  assert.equal(first.status, 201)
  assert.equal(second.status, 200)
  assert.equal(second.body.orderNo, first.body.orderNo)
  assert.equal(await Order.countDocuments({ idempotencyKey: 'same-key' }), 1)
  assert.equal((await Product.findOne({ slug: 'idem' })).stock, 4)
})

test('a coupon is applied once and the stock log is written', async () => {
  await Product.create(product('coupon-item', { stock: 3 }))
  await Coupon.create({ code: 'TENOFF', percent: 10, usageLimit: 5, active: true })

  const res = await call(srv.base, '/api/orders', {
    method: 'POST',
    headers: { 'Idempotency-Key': 'coupon-1' },
    body: {
      items: [{ slug: 'coupon-item', packKey: '1', qty: 1 }],
      couponCode: 'tenoff',
      address: ADDRESS,
      email: 'coupon@example.com',
    },
  })

  assert.equal(res.status, 201)
  assert.equal(res.body.couponCode, 'TENOFF')
  assert.equal(res.body.discountFils, 90)
  assert.equal(res.body.totalFils, 2810)
  assert.equal((await Coupon.findOne({ code: 'TENOFF' })).usedCount, 1)

  const logs = await StockLog.find({ orderId: res.body.id })
  assert.equal(logs.length, 1)
  assert.equal(logs[0].change, -1)
  assert.equal(logs[0].previousStock, 3)
  assert.equal(logs[0].newStock, 2)
})

test('an unknown coupon is refused before any stock moves', async () => {
  await Product.create(product('bad-coupon', { stock: 3 }))
  const res = await call(srv.base, '/api/orders', {
    method: 'POST',
    headers: { 'Idempotency-Key': 'coupon-bad' },
    body: {
      items: [{ slug: 'bad-coupon', packKey: '1', qty: 1 }],
      couponCode: 'NOPE',
      address: ADDRESS,
      email: 'coupon@example.com',
    },
  })

  assert.equal(res.status, 400)
  assert.equal((await Product.findOne({ slug: 'bad-coupon' })).stock, 3)
})

test('an order without an idempotency key is refused', async () => {
  const res = await call(srv.base, '/api/orders', {
    method: 'POST',
    body: { items: [{ slug: 'priced', packKey: '1', qty: 1 }], address: ADDRESS, email: 'nokey@example.com' },
  })
  assert.equal(res.status, 400)
})
