import mongoose from 'mongoose'

const localized = () => ({
  en: { type: String, default: '', trim: true },
  ar: { type: String, default: '', trim: true },
})

// A product's `category` field holds a category's key. CSV imports and product
// saves create a category automatically the first time a new key is used, so
// staff only open the Categories screen to add Arabic names, pictures and colours.
const categorySchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: localized(),
    subtitle: localized(),
    color: { type: String, default: '', trim: true },
    image: { type: String, default: '', trim: true },
    order: { type: Number, default: 100 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
)

export default mongoose.model('Category', categorySchema)
