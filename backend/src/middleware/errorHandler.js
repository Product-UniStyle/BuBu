import { ApiError } from '../lib/errors.js'

export function notFound(req, res) {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` })
}

export function errorHandler(err, _req, res, _next) {
  if (res.headersSent) return
  let status = err.status || 500
  let message = err.message || 'Something went wrong'
  let details = err.details

  if (err.name === 'ZodError') {
    status = 400
    message = 'Some fields are invalid'
    details = err.issues?.map(i => ({ path: i.path.join('.'), message: i.message }))
  } else if (err.name === 'ValidationError') {
    status = 400
    details = Object.values(err.errors).map(e => ({ path: e.path, message: e.message }))
  } else if (err.name === 'CastError') {
    status = 400
    message = 'Invalid id'
  } else if (err.code === 11000) {
    status = 409
    message = `That ${Object.keys(err.keyPattern ?? { value: 1 })[0]} is already used`
  } else if (err.type === 'entity.too.large') {
    status = 413
    message = 'That file is too large'
  }

  if (status >= 500) console.error(err)
  if (!(err instanceof ApiError) && status >= 500) message = 'Something went wrong'
  res.status(status).json({ error: message, ...(details ? { details } : {}) })
}
