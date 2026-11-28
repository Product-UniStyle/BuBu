import rateLimit from 'express-rate-limit'

const WINDOW_MS = 10 * 60 * 1000

function make(envName, fallback, message) {
  return rateLimit({
    windowMs: WINDOW_MS,
    limit: Number(process.env[envName]) || fallback,
    legacyHeaders: false,
    message: { error: message },
  })
}

export const orderCreateLimiter = make(
  'ORDER_RATE_LIMIT_MAX',
  30,
  'Too many orders from this connection. Please try again in a few minutes.',
)

export const orderLookupLimiter = make(
  'LOOKUP_RATE_LIMIT_MAX',
  20,
  'Too many order lookups from this connection. Please try again in a few minutes.',
)
