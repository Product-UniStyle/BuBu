// Starts a MongoDB just for BuBu on this computer:   npm run db
// - Port 27018, so it never touches the shared MongoDB on 27017 that other projects use.
// - Data lives in backend/.mongo-data (ignored by git).
// - Runs as a one-member replica set named rs0. MongoDB only allows "all or nothing"
//   saves (transactions) on a replica set, and the CSV import needs those.
// The first start also switches the replica set on, so mongosh is not needed.
// Leave this window open while you work; press Ctrl+C to stop the database.
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mongoose from 'mongoose'

const { MongoClient } = mongoose.mongo

const PORT = 27018
const here = path.dirname(fileURLToPath(import.meta.url))
const dataDir = path.resolve(here, '..', '.mongo-data')

function findMongod() {
  if (process.env.MONGOD_PATH) return process.env.MONGOD_PATH
  if (process.platform !== 'win32') return 'mongod'
  const root = 'C:\\Program Files\\MongoDB\\Server'
  const versions = fs.existsSync(root)
    ? fs.readdirSync(root).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
    : []
  for (const v of versions) {
    const exe = path.join(root, v, 'bin', 'mongod.exe')
    if (fs.existsSync(exe)) return exe
  }
  throw new Error('mongod.exe not found. Install MongoDB Server, or set MONGOD_PATH to mongod.exe.')
}

fs.mkdirSync(dataDir, { recursive: true })
const mongod = spawn(findMongod(), [
  '--port', String(PORT),
  '--bind_ip', '127.0.0.1',
  '--replSet', 'rs0',
  '--dbpath', dataDir,
], { stdio: ['ignore', 'ignore', 'inherit'] })

mongod.on('exit', code => {
  console.log(`BuBu database stopped${code ? ` (exit code ${code})` : ''}.`)
  process.exit(code ?? 0)
})
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => mongod.kill())

// Wait for it to answer, then switch the replica set on if this is the first start.
const client = new MongoClient(`mongodb://127.0.0.1:${PORT}/?directConnection=true`, { serverSelectionTimeoutMS: 2000 })
for (let attempt = 1; ; attempt++) {
  try { await client.connect(); break } catch (err) {
    if (attempt === 30) { console.error('The BuBu database did not start:', err.message); mongod.kill(); process.exit(1) }
    await new Promise(r => setTimeout(r, 1000))
  }
}
const admin = client.db('admin')
try {
  await admin.command({ replSetGetStatus: 1 })
} catch (err) {
  if (err.codeName !== 'NotYetInitialized') throw err
  await admin.command({ replSetInitiate: { _id: 'rs0', members: [{ _id: 0, host: `127.0.0.1:${PORT}` }] } })
  console.log('First start: replica set switched on.')
}
for (let i = 0; i < 30 && !(await admin.command({ hello: 1 })).isWritablePrimary; i++) {
  await new Promise(r => setTimeout(r, 500))
}
await client.close()
console.log(`BuBu database is ready on port ${PORT}. Keep this window open; Ctrl+C stops it.`)
