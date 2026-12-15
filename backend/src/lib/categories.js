import Category from '../models/Category.js'

// Turns whatever was typed ("Veggie Puff", "fruit-&-veggie-chips") into a safe key:
// lowercase letters, numbers and single dashes. Safe to put in a link.
export const categoryKey = text =>
  String(text ?? '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

// "veggie-puff" -> "Veggie Puff", the name a new category starts with.
export const prettyName = key =>
  key.split('-').filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ')

// How many single-letter edits turn a into b (insert, delete or change a letter).
function editDistance(a, b) {
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0]
    prev[0] = i
    for (let j = 1; j <= b.length; j++) {
      const up = prev[j]
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1))
      diag = up
    }
  }
  return prev[b.length]
}

// An existing key that a new key is probably a typo of, such as veggie-puf for
// veggie-puff, or fruit-bite for fruit-bites. null when nothing is that close.
export function looksLikeTypoOf(key, knownKeys) {
  let best = null
  let bestDistance = Infinity
  for (const known of knownKeys) {
    if (known === key) return null
    const d = editDistance(key, known)
    if (d < bestDistance) { best = known; bestDistance = d }
  }
  // Short keys need a closer match, so "nuts" and "oats" are not mixed up.
  const limit = Math.min(key.length, best?.length ?? 0) <= 5 ? 1 : 2
  return bestDistance <= limit ? best : null
}

// Creates any of these keys that do not exist yet. Existing categories are left alone.
export async function ensureCategories(keys, { session } = {}) {
  const unique = [...new Set(keys.filter(Boolean))]
  if (!unique.length) return
  await Category.bulkWrite(
    unique.map(key => ({
      updateOne: {
        filter: { key },
        update: { $setOnInsert: { key, name: { en: prettyName(key), ar: '' } } },
        upsert: true,
      },
    })),
    { session, ordered: false },
  )
}
