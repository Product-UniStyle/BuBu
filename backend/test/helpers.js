import mongoose from 'mongoose'
import app from '../src/app.js'

const BASE_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27018/BUBU_test?replicaSet=rs0'

// Each test file gets its own database so no file can drop another file's data.
export function testUri(name) {
  const [head, query] = BASE_URI.split('?')
  const slash = head.lastIndexOf('/')
  return `${head.slice(0, slash + 1)}${name}${query ? `?${query}` : ''}`
}

export async function startTestServer(name = 'bubu_test') {
  await mongoose.connect(testUri(name))
  // Clearing documents is deterministic: dropping the database can leave it
  // in a "drop pending" state that refuses new collections for a few seconds.
  const db = mongoose.connection.db
  const collections = await db.listCollections().toArray()
  for (const collection of collections) await db.collection(collection.name).deleteMany({})
  await Promise.all(Object.values(mongoose.models).map(model => model.init()))
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  return {
    base: `http://127.0.0.1:${server.address().port}`,
    async close() {
      server.closeAllConnections?.()
      await new Promise(resolve => server.close(resolve))
      await mongoose.disconnect()
    },
  }
}

export async function call(base, path, { method = 'GET', body, token, headers } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  const text = await res.text()
  let parsed = text
  try { parsed = JSON.parse(text) } catch { /* not json */ }
  return { status: res.status, body: parsed }
}

export const ADDRESS = {
  name: 'Test Buyer',
  phone: '+971501234567',
  emirate: 'Dubai',
  area: 'Jumeirah Village Circle',
  street: 'Villa 12, Street 4',
  notes: '',
}

export const product = (slug, overrides = {}) => ({
  slug,
  name: { en: slug.replace(/-/g, ' '), ar: '' },
  category: 'fruit-bites',
  packs: [{ key: '1', label: { en: '1 pouch', ar: '' }, size: '40 g', units: 1, priceFils: 900, compareAtFils: null }],
  stock: 10,
  active: true,
  ...overrides,
})
