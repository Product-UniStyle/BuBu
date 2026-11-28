import mongoose from 'mongoose'

const stockLogSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    staffId: { type: mongoose.Schema.Types.ObjectId, ref: 'StaffUser', default: null },
    change: { type: Number, required: true },
    previousStock: { type: Number, required: true },
    newStock: { type: Number, required: true },
    reason: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)

stockLogSchema.index({ productId: 1, createdAt: -1 })

export default mongoose.model('StockLog', stockLogSchema)
