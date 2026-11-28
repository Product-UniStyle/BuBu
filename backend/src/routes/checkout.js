import { Router } from 'express'

const router = Router()

// Phase 7 (Stripe) is intentionally not part of this build.
router.post('/session', (_req, res) => {
  res.status(503).json({ error: 'Online payment is not configured. Please choose cash on delivery.' })
})

router.post('/webhook', (_req, res) => {
  res.status(501).json({ error: 'No payment provider is configured' })
})

export default router
