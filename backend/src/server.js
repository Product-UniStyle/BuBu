import 'dotenv/config'
import { connectDb } from './lib/db.js'
import app from './app.js'

const port = Number(process.env.PORT) || 4000
const host = '127.0.0.1'
const uri = process.env.MONGODB_URI

if (!uri) {
  console.error('MONGODB_URI is missing. Copy backend/.env.example to backend/.env and fill it in.')
  process.exit(1)
}

try {
  await connectDb(uri)
  console.log(`MongoDB connected (${uri.replace(/\/\/[^@]*@/, '//')})`)
} catch (err) {
  console.error('Database connection failed:', err.message)
  process.exit(1)
}

app.listen(port, host, () => {
  console.log(`BUBU API listening on http://${host}:${port}`)
})
