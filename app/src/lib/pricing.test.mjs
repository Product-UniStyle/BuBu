import { test } from 'node:test'
import assert from 'node:assert/strict'
import { orderTotals, packPrice, aed } from './pricing.ts'

test('pricing matches the mock', () => {
  assert.equal(packPrice(9, 5.5), 50)
  assert.equal(aed(9), 'AED 9.00')
  assert.deepEqual(orderTotals(0, false), { sub: 0, disc: 0, ship: 0, total: 0 })
  assert.deepEqual(orderTotals(74, false), { sub: 74, disc: 0, ship: 15, total: 89 })
  assert.deepEqual(orderTotals(75, false), { sub: 75, disc: 0, ship: 0, total: 75 })
  // coupon pushes the order under the free-delivery limit
  assert.deepEqual(orderTotals(80, true), { sub: 80, disc: 8, ship: 15, total: 87 })
})
