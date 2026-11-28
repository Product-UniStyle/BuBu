import mongoose from 'mongoose'

const addressSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    emirate: { type: String, required: true, trim: true },
    area: { type: String, required: true, trim: true },
    street: { type: String, required: true, trim: true },
    notes: { type: String, default: '', trim: true },
  },
  { _id: true, timestamps: true },
)

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, default: '', trim: true },
    addresses: { type: [addressSchema], default: [] },
    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    resetTokenHash: { type: String, default: null },
    resetTokenExpiresAt: { type: Date, default: null },
  },
  { timestamps: true },
)

export default mongoose.model('User', userSchema)
