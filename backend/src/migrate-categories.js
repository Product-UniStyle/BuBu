// One-time setup for the Categories list. Safe to run again: it only adds what is missing.
//   npm run migrate:categories -- --dry-run   shows what would change, writes nothing
//   npm run migrate:categories                makes the changes
// 1. Product categories that are not safe in a link (fruit-&-veggie-chips) are renamed
//    to their safe form (fruit-veggie-chips) on every product that uses them.
// 2. Every category a product uses gets a Categories entry, plus the four the store
//    started with, which keep their old names, colours and subtitles.
import 'dotenv/config'
import mongoose from 'mongoose'
import Category from './models/Category.js'
import Product from './models/Product.js'
import { categoryKey, prettyName } from './lib/categories.js'

const STARTERS = {
  'fruit-bites': { name: 'Fruit Bites', subtitle: 'Real fruit, fun shapes', color: '#d81f5f', order: 1 },
  'baked-crackers': { name: 'Baked Crackers', subtitle: 'Baked, never fried', color: '#3fb8e0', order: 2 },
  'fruit-rolls': { name: 'Fruit Rolls', subtitle: 'Learn your ABCs', color: '#b48be0', order: 3 },
  multipacks: { name: 'Multipacks', subtitle: 'A week of lunchboxes', color: '#1f6b35', order: 4 },
}

const dryRun = process.argv.includes('--dry-run')
if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set')
await mongoose.connect(process.env.MONGODB_URI)

const used = await Product.distinct('category')
for (const key of used) {
  const safe = categoryKey(key)
  if (!safe || safe === key) continue
  const n = await Product.countDocuments({ category: key })
  console.log(`${dryRun ? 'Would rename' : 'Renaming'} "${key}" -> "${safe}" on ${n} products`)
  if (!dryRun) await Product.updateMany({ category: key }, { $set: { category: safe } })
}

const wanted = [...new Set([...Object.keys(STARTERS), ...used.map(categoryKey).filter(Boolean)])]
const have = new Set((await Category.find({}, { key: 1 }).lean()).map(c => c.key))
for (const key of wanted) {
  if (have.has(key)) { console.log(`Already listed: ${key}`); continue }
  const starter = STARTERS[key]
  const doc = {
    key,
    name: { en: starter?.name ?? prettyName(key), ar: '' },
    subtitle: { en: starter?.subtitle ?? '', ar: '' },
    color: starter?.color ?? '',
    order: starter?.order ?? 100,
  }
  console.log(`${dryRun ? 'Would add' : 'Adding'} category: ${key} ("${doc.name.en}")`)
  if (!dryRun) await Category.create(doc)
}

await mongoose.disconnect()
console.log(dryRun ? 'Practice run only. Nothing was changed.' : 'Done.')
