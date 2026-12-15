// npm run dev: starts everything the backend needs, in one window.
// - If MONGODB_URI points at the local BuBu database (port 27018) and it is not running,
//   it starts it first (same as "npm run db") and waits until it is ready.
// - Then it starts the backend, restarting it when code changes (node --watch).
// Ctrl+C stops both. A database that was already running (say, in another window)
// is left running.
import 'dotenv/config'
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mongoose from 'mongoose'

const { MongoClient } = mongoose.mongo
const here = path.dirname(fileURLToPath(import.meta.url))
const backendDir = path.resolve(here, '..')
const LOCAL_DB = /^mongodb:\/\/(127\.0\.0\.1|localhost):27018\//

async function dbReady() {
  const client = new MongoClient('mongodb://127.0.0.1:27018/?directConnection=true', { serverSelectionTimeoutMS: 1500 })
  try {
    await client.connect()
    return Boolean((await client.db('admin').command({ hello: 1 })).isWritablePrimary)
  } catch {
    return false
  } finally {
    await client.close().catch(() => {})
  }
}

const children = []
const run = (args, label) => {
  const child = spawn(process.execPath, args, { cwd: backendDir, stdio: 'inherit' })
  children.push(child)
  child.on('exit', code => {
    if (stopping) return
    console.log(`${label} stopped${code ? ` (exit code ${code})` : ''}. Stopping the rest.`)
    stopAll(code ?? 0)
  })
  return child
}

let stopping = false
function stopAll(code = 0) {
  if (stopping) return
  stopping = true
  for (const child of children) if (child.exitCode === null) child.kill()
  setTimeout(() => process.exit(code), 1500)
}
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => stopAll(0))

if (LOCAL_DB.test(process.env.MONGODB_URI ?? '')) {
  if (await dbReady()) {
    console.log('BuBu database already running on port 27018.')
  } else {
    console.log('Starting the BuBu database…')
    run(['scripts/local-db.js'], 'BuBu database')
    let ready = false
    for (let i = 0; i < 60 && !ready && !stopping; i++) {
      await new Promise(r => setTimeout(r, 1000))
      ready = await dbReady()
    }
    if (!ready) {
      console.error('The BuBu database did not start. See the messages above.')
      stopAll(1)
    }
  }
}

if (!stopping) run(['--watch', 'src/server.js'], 'Backend')
