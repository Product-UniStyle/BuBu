import mongoose from 'mongoose'

const staffSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, enum: ['admin', 'editor'] },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
)

export default mongoose.model('StaffUser', staffSchema)
