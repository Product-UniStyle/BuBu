import mongoose from 'mongoose'

const localized = () => ({
  en: { type: String, default: '' },
  ar: { type: String, default: '' },
})

export const ORDER_STATUSES = ['placed', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded']

const itemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    slug: { type: String, required: true },
    name: localized(),
    packKey: { type: String, required: true },
    packLabel: localized(),
    image: { type: String, default: '' },
    units: { type: Number, required: true, min: 1 },
    qty: { type: Number, required: true, min: 1 },
    unitPriceFils: { type: Number, required: true, min: 0 },
  },
  { _id: false },
)

const addressSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true },
    emirate: { type: String, required: true },
    area: { type: String, required: true },
    street: { type: String, required: true },
    notes: { type: String, default: '' },
  },
  { _id: false },
)

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ORDER_STATUSES, required: true },
    at: { type: Date, default: Date.now },
    by: { type: String, default: 'system' },
  },
  { _id: false },
)

const orderSchema = new mongoose.Schema(
  {
    orderNo: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    items: { type: [itemSchema], default: [] },
    address: { type: addressSchema, required: true },
    couponCode: { type: String, default: null },
    subtotalFils: { type: Number, required: true },
    discountFils: { type: Number, default: 0 },
    shippingFils: { type: Number, default: 0 },
    codFeeFils: { type: Number, default: 0 },
    vatFils: { type: Number, default: 0 },
    totalFils: { type: Number, required: true },
    payment: {
      method: { type: String, enum: ['cod'], default: 'cod' },
      status: { type: String, enum: ['pending', 'paid'], default: 'pending' },
      providerRef: { type: String, default: null },
    },
    status: { type: String, enum: ORDER_STATUSES, default: 'placed' },
    statusHistory: { type: [historySchema], default: [] },
    idempotencyKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true },
)

orderSchema.index({ userId: 1, createdAt: -1 })
orderSchema.index({ status: 1, createdAt: -1 })

export default mongoose.model('Order', orderSchema)
