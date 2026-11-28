import { test } from 'node:test'
import assert from 'node:assert/strict'
import { orderTotals } from '../src/lib/pricing.js'

test('an empty cart costs nothing', () => {
  assert.deepEqual(orderTotals(0), {
    subtotalFils: 0, discountFils: 0, shippingFils: 0, codFeeFils: 0, totalFils: 0, vatFils: 0,
  })
})

test('below AED 75 adds delivery and the COD fee', () => {
  assert.deepEqual(orderTotals(7400), {
    subtotalFils: 7400, discountFils: 0, shippingFils: 1500, codFeeFils: 500, totalFils: 9400, vatFils: 448,
  })
})

test('AED 75 before discount gets free delivery but still pays COD', () => {
  assert.deepEqual(orderTotals(7500), {
    subtotalFils: 7500, discountFils: 0, shippingFils: 0, codFeeFils: 500, totalFils: 8000, vatFils: 381,
  })
})

test('a coupon that drops the total under AED 75 brings delivery back', () => {
  assert.deepEqual(orderTotals(8000, 10), {
    subtotalFils: 8000, discountFils: 800, shippingFils: 1500, codFeeFils: 500, totalFils: 9200, vatFils: 438,
  })
})

test('discount is rounded to whole fils', () => {
  const totals = orderTotals(900, 10)
  assert.equal(totals.discountFils, 90)
  assert.equal(totals.totalFils, 900 - 90 + 1500 + 500)
})

test('VAT is the included portion of the total, never added on top', () => {
  const totals = orderTotals(7500)
  assert.equal(totals.vatFils, Math.round((totals.totalFils * 5) / 105))
  assert.ok(totals.vatFils < totals.totalFils)
})
