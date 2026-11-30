import mongoose from 'mongoose'

const localized = () => ({
  en: { type: String, default: '', trim: true },
  ar: { type: String, default: '', trim: true },
})

const packSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, trim: true },
    label: localized(),
    size: { type: String, default: '', trim: true },
    units: { type: Number, required: true, min: 1 },
    priceFils: { type: Number, required: true, min: 0 },
    compareAtFils: { type: Number, default: null, min: 0 },
  },
  { _id: false },
)

const nutritionSchema = new mongoose.Schema(
  {
    energy: { type: String, default: '' },
    fat: { type: String, default: '' },
    carbohydrate: { type: String, default: '' },
    sugars: { type: String, default: '' },
    fibre: { type: String, default: '' },
    protein: { type: String, default: '' },
    salt: { type: String, default: '' },
  },
  { _id: false },
)

const productSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: localized(), required: true },
    description: localized(),
    category: { type: String, required: true, trim: true, index: true },
    flavour: { type: String, default: '', trim: true },
    mascot: { type: String, default: '', trim: true },
    color: { type: String, default: '#ffd23f', trim: true },
    ingredients: localized(),
    allergen: localized(),
    tags: { type: [String], default: [] },
    images: { type: [String], default: [] },
    packs: { type: [packSchema], default: [] },
    nutrition: { type: nutritionSchema, default: () => ({}) },
    storage: localized(),
    ageYears: { type: Number, default: 1, min: 0 },
    stock: { type: Number, default: 0, min: 0 },
    best: { type: Boolean, default: false },
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
)

export default mongoose.model('Product', productSchema)
