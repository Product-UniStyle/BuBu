import jwt from 'jsonwebtoken'

const secret = name => {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is missing from backend/.env`)
  return value
}

const customerSecret = () => secret('JWT_SECRET')
const staffSecret = () => secret('ADMIN_JWT_SECRET')

export const signCustomer = user =>
  jwt.sign({ sub: String(user._id), type: 'customer' }, customerSecret(), { expiresIn: '30d' })

export const signStaff = staff =>
  jwt.sign({ sub: String(staff._id), type: 'staff', role: staff.role }, staffSecret(), { expiresIn: '12h' })

export function readToken(token) {
  if (!token) return null
  for (const [secret, type] of [[customerSecret(), 'customer'], [staffSecret(), 'staff']]) {
    try {
      const payload = jwt.verify(token, secret)
      if (payload.type === type) return payload
    } catch {
      // try the next secret
    }
  }
  return null
}

export const bearer = req => {
  const header = req.get('authorization') || ''
  return header.startsWith('Bearer ') ? header.slice(7) : null
}
