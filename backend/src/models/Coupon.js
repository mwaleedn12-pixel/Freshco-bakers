const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const couponSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    type: { type: String, enum: ['PERCENTAGE', 'FIXED'], required: true },
    value: { type: Number, required: true, min: 0 },
    min_order_amount: { type: Number, default: null },
    usage_limit: { type: Number, default: null },
    per_customer_limit: { type: Number, default: null },
    starts_at: { type: Date, default: null },
    expires_at: { type: Date, default: null },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: {
      transform(_doc, ret) {
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

couponSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('coupons');
  next();
});

module.exports = mongoose.model('Coupon', couponSchema);
