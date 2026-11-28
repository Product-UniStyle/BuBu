// Display helpers. The server is authoritative for every real total; this mirrors its
// rules only so the bag can show a number before the quote arrives.
export const packPrice = (price: number, multiplier: number) => Math.round(price * multiplier)

export const aed = (n: number) => 'AED ' + n.toFixed(2)

export function orderTotals(sub: number, discountPercent = 0) {
  const disc = Math.round(sub * discountPercent) / 100
  const after = sub - disc
  const ship = sub === 0 || after >= 75 ? 0 : 15
  const cod = sub === 0 ? 0 : 5
  const total = after + ship + cod
  const vat = Math.round((total * 5) / 105 * 100) / 100
  return { sub, disc, ship, cod, vat, total }
}
