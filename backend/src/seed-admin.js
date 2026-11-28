import 'dotenv/config'
import crypto from 'node:crypto'
import bcrypt from 'bcryptjs'
import { connectDb, disconnectDb } from './lib/db.js'
import StaffUser from './models/StaffUser.js'

// No passwords live in this file. Set SEED_*_PASSWORD, or let the script
// generate one and print it once so it can be stored safely.
const ACCOUNTS = [
  {
    email: (process.env.SEED_ADMIN_EMAIL || 'admin@bubu.local').trim().toLowerCase(),
    name: 'BUBU Admin',
    role: 'admin',
    password: process.env.SEED_ADMIN_PASSWORD,
  },
  {
    email: (process.env.SEED_EDITOR_EMAIL || 'editor@bubu.local').trim().toLowerCase(),
    name: 'BUBU Editor',
    role: 'editor',
    password: process.env.SEED_EDITOR_PASSWORD,
  },
]

function passwordFor(given) {
  const value = (given ?? '').trim()
  if (value) {
    if (value.length < 12) {
      console.error('SEED_ADMIN_PASSWORD and SEED_EDITOR_PASSWORD must be at least 12 characters.')
      process.exit(1)
    }
    return { value, generated: false }
  }
  return { value: crypto.randomBytes(12).toString('base64url'), generated: true }
}

const uri = process.env.MONGODB_URI
if (!uri) {
  console.error('MONGODB_URI is missing')
  process.exit(1)
}

await connectDb(uri)

for (const account of ACCOUNTS) {
  const { value, generated } = passwordFor(account.password)
  const passwordHash = await bcrypt.hash(value, 10)
  const note = generated ? ' (generated, shown once)' : ''
  const existing = await StaffUser.findOne({ email: account.email })
  if (existing) {
    existing.passwordHash = passwordHash
    await existing.save()
    console.log(`reset ${existing.role}: ${account.email} / ${value}${note}`)
    continue
  }
  await StaffUser.create({ email: account.email, passwordHash, name: account.name, role: account.role })
  console.log(`created ${account.role}: ${account.email} / ${value}${note}`)
}

await disconnectDb()
