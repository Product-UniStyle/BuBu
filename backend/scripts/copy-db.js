// Copies the online database into the local BuBu database:   npm run db:copy
// The online database is only read, never changed.
// From: ONLINE_MONGODB_URI in .env (your Atlas database)
// To:   MONGODB_URI in .env, which must point at this computer (127.0.0.1 or localhost).
// The local copy is replaced completely each time, so run it again to refresh local data.
// Start the local database first with: npm run db
import 'dotenv/config'
import mongoose from 'mongoose'

const { MongoClient } = mongoose.mongo
const from = process.env.ONLINE_MONGODB_URI
const to = process.env.MONGODB_URI

if (!from) throw new Error('Set ONLINE_MONGODB_URI in backend/.env to your online (Atlas) database.')
if (!to || !/^mongodb:\/\/(127\.0\.0\.1|localhost)[:/]/.test(to)) {
  throw new Error('MONGODB_URI must point at this computer (mongodb://127.0.0.1:...). Refusing to overwrite any other database.')
}
if (from === to) throw new Error('ONLINE_MONGODB_URI and MONGODB_URI are the same database.')

const source = new MongoClient(from)
const target = new MongoClient(to)
await source.connect()
await target.connect()
const src = source.db()
const dst = target.db()
console.log(`Copying "${src.databaseName}" (online) -> "${dst.databaseName}" (this computer)`)

const collections = (await src.listCollections({ type: 'collection' }).toArray())
  .filter(c => !c.name.startsWith('system.'))
for (const { name } of collections) {
  const docs = await src.collection(name).find().toArray()
  await dst.collection(name).drop().catch(() => {})
  if (docs.length) await dst.collection(name).insertMany(docs, { ordered: false })
  // Unique rules (one slug per product, one email per account…) come across too.
  const indexes = (await src.collection(name).indexes()).filter(i => i.name !== '_id_')
  if (indexes.length) {
    await dst.collection(name).createIndexes(indexes.map(({ v: _v, ns: _ns, ...spec }) => spec))
  }
  console.log(`  ${name}: ${docs.length}`)
}

await source.close()
await target.close()
console.log('Done. The online database was not changed.')
