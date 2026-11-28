// All amounts are whole fils. Prices already include 5% VAT.
export const FREE_SHIPPING_FILS = 7500
export const SHIPPING_FILS = 1500
export const COD_FEE_FILS = 500
export const VAT_RATE = 0.05

export function orderTotals(subtotalFils, discountPercent = 0) {
  const sub = Math.max(0, Math.round(subtotalFils))
  const discountFils = Math.round((sub * Math.max(0, discountPercent)) / 100)
  const afterDiscount = sub - discountFils
  const shippingFils = sub === 0 || afterDiscount >= FREE_SHIPPING_FILS ? 0 : SHIPPING_FILS
  const codFeeFils = sub === 0 ? 0 : COD_FEE_FILS
  const totalFils = afterDiscount + shippingFils + codFeeFils
  // VAT is included in the total, so this is the VAT portion of it.
  const vatFils = Math.round((totalFils * VAT_RATE) / (1 + VAT_RATE))
  return { subtotalFils: sub, discountFils, shippingFils, codFeeFils, totalFils, vatFils }
}

export const filsToAed = fils => Math.round(fils) / 100
export const aedToFils = aed => Math.round(Number(aed) * 100)
