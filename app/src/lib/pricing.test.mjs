import { test } from 'node:test'
import assert from 'node:assert/strict'
import { orderTotals, packPrice, aed } from './pricing.ts'

test('pack price and formatting match the store', () => {
  assert.equal(packPrice(9, 5.5), 50)
  assert.equal(aed(9), 'AED 9.00')
  assert.equal(aed(9.5), 'AED 9.50')
})

test('an empty bag costs nothing', () => {
  assert.deepEqual(orderTotals(0), { sub: 0, disc: 0, ship: 0, cod: 0, vat: 0, total: 0 })
})

test('below AED 75 adds delivery and the COD fee', () => {
  assert.deepEqual(orderTotals(74), { sub: 74, disc: 0, ship: 15, cod: 5, vat: 4.48, total: 94 })
})

test('AED 75 before discount gets free delivery but still pays COD', () => {
  assert.deepEqual(orderTotals(75), { sub: 75, disc: 0, ship: 0, cod: 5, vat: 3.81, total: 80 })
})

test('a coupon that drops the total under AED 75 brings delivery back', () => {
  assert.deepEqual(orderTotals(80, 10), { sub: 80, disc: 8, ship: 15, cod: 5, vat: 4.38, total: 92 })
})
