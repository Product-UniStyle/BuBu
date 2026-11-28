import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import StaffUser from '../../models/StaffUser.js'
import { ApiError, asyncHandler } from '../../lib/errors.js'

const router = Router()

const staffJson = s => ({ id: String(s._id), name: s.name, email: s.email, role: s.role, active: s.active, createdAt: s.createdAt })

router.get('/', asyncHandler(async (_req, res) => {
  res.json((await StaffUser.find().sort({ createdAt: 1 }).lean()).map(staffJson))
}))

router.post('/', asyncHandler(async (req, res) => {
  const body = z.object({
    email: z.string().email(),
    password: z.string().min(8, 'Use at least 8 characters'),
    name: z.string().trim().min(1),
    role: z.enum(['admin', 'editor']),
  }).parse(req.body)
  if (await StaffUser.exists({ email: body.email.toLowerCase() })) throw new ApiError(409, 'That email is already used')
  const staff = await StaffUser.create({
    email: body.email.toLowerCase(),
    passwordHash: await bcrypt.hash(body.password, 10),
    name: body.name,
    role: body.role,
  })
  res.status(201).json(staffJson(staff))
}))

router.put('/:id', asyncHandler(async (req, res) => {
  const body = z.object({
    name: z.string().trim().min(1).optional(),
    role: z.enum(['admin', 'editor']).optional(),
    active: z.boolean().optional(),
    password: z.string().min(8).optional(),
  }).parse(req.body)

  const staff = await StaffUser.findById(req.params.id)
  if (!staff) throw new ApiError(404, 'Staff member not found')
  const self = String(staff._id) === String(req.staff._id)
  if (self && body.active === false) throw new ApiError(400, 'You cannot deactivate your own account')
  if (self && body.role && body.role !== staff.role) throw new ApiError(400, 'You cannot change your own role')

  if (body.name) staff.name = body.name
  if (body.role) staff.role = body.role
  if (body.active !== undefined) staff.active = body.active
  if (body.password) staff.passwordHash = await bcrypt.hash(body.password, 10)
  await staff.save()
  res.json(staffJson(staff))
}))

export default router
