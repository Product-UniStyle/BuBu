// Pure price math, no imports, so `node --test` can run it directly.
export const packPrice = (price: number, multiplier: number) => Math.round(price * multiplier)

export const aed = (n: number) => 'AED ' + n.toFixed(2)

export function orderTotals(sub: number, hasCoupon: boolean) {
  const disc = hasCoupon ? Math.round(sub * 0.1 * 100) / 100 : 0
  const ship = sub - disc >= 75 || sub === 0 ? 0 : 15
  return { sub, disc, ship, total: sub - disc + ship }
}
