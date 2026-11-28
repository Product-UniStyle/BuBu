import { ApiError } from '../lib/errors.js'
import { bearer, readToken } from '../lib/tokens.js'
import User from '../models/User.js'
import StaffUser from '../models/StaffUser.js'

export async function optionalCustomer(req, _res, next) {
  try {
    const payload = readToken(bearer(req))
    if (payload?.type === 'customer') {
      const user = await User.findById(payload.sub)
      if (user) req.user = user
    }
    next()
  } catch (err) {
    next(err)
  }
}

export async function requireCustomer(req, _res, next) {
  try {
    const payload = readToken(bearer(req))
    const user = payload?.type === 'customer' ? await User.findById(payload.sub) : null
    if (!user) return next(new ApiError(401, 'Please sign in'))
    req.user = user
    next()
  } catch (err) {
    next(err)
  }
}

// Every admin request re-reads the staff user, so deactivating or demoting takes effect at once.
export function requireStaff(...roles) {
  return async (req, _res, next) => {
    try {
      const payload = readToken(bearer(req))
      if (payload?.type !== 'staff') return next(new ApiError(401, 'Staff sign-in required'))
      const staff = await StaffUser.findById(payload.sub)
      if (!staff || !staff.active) return next(new ApiError(401, 'This staff account is not active'))
      if (roles.length && !roles.includes(staff.role)) {
        return next(new ApiError(403, 'You do not have access to this'))
      }
      req.staff = staff
      next()
    } catch (err) {
      next(err)
    }
  }
}
