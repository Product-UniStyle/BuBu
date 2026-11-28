import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import mongoose from 'mongoose'
import { errorHandler, notFound } from './middleware/errorHandler.js'
import { uploadDir } from './lib/uploads.js'
import productsRouter from './routes/products.js'
import authRouter from './routes/auth.js'
import accountRouter from './routes/account.js'
import ordersRouter from './routes/orders.js'
import checkoutRouter from './routes/checkout.js'
import adminRouter from './routes/admin/index.js'

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', 1)

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean)

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(cors({
  origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin)),
  allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
}))
app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended: false }))
app.use('/uploads', express.static(uploadDir, { maxAge: '7d', fallthrough: true }))

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'bubu-api', db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' })
})

app.use('/api/products', productsRouter)
app.use('/api/auth', authRouter)
app.use('/api/account', accountRouter)
app.use('/api/orders', ordersRouter)
app.use('/api/checkout', checkoutRouter)
app.use('/api/admin', adminRouter)

app.use(notFound)
app.use(errorHandler)

export default app
