import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'

// Set before the app is imported so the limiters pick up the low limits.
process.env.ORDER_RATE_LIMIT_MAX = '2'
process.env.LOOKUP_RATE_LIMIT_MAX = '2'

const { ADDRESS, call, product, startTestServer } = await import('./helpers.js')
const { default: Product } = await import('../src/models/Product.js')
const { default: Order } = await import('../src/models/Order.js')

let srv

before(async () => {
  srv = await startTestServer('bubu_test_ratelimit')
  await Product.create(product('limited', { stock: 20 }))
})
after(async () => { await srv.close() })

test('order creation is rate limited per connection', async () => {
  const body = { items: [{ slug: 'limited', packKey: '1', qty: 1 }], address: ADDRESS, email: 'limited@example.com' }
  const statuses = []
  for (let i = 0; i < 3; i++) {
    const res = await call(srv.base, '/api/orders', {
      method: 'POST',
      body,
      headers: { 'Idempotency-Key': `limited-${i}` },
    })
    statuses.push(res.status)
  }

  assert.deepEqual(statuses.slice(0, 2), [201, 201])
  assert.equal(statuses[2], 429)
})

test('guest order lookup is rate limited per connection', async () => {
  await Order.create({
    orderNo: 'BU-LOOKUP-1',
    email: 'lookup@example.com',
    address: ADDRESS,
    subtotalFils: 900,
    totalFils: 900,
  })

  const statuses = []
  for (let i = 0; i < 3; i++) {
    const res = await call(srv.base, '/api/orders/lookup?no=BU-LOOKUP-1&email=lookup@example.com')
    statuses.push(res.status)
  }

  assert.deepEqual(statuses.slice(0, 2), [200, 200])
  assert.equal(statuses[2], 429)
})
