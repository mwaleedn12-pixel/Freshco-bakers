const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const couponUsageSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    coupon_id: { type: Number, required: true, index: true },
    order_id: { type: Number, required: true },
    customer_id: { type: Number, default: null },
    used_at: { type: Date, default: Date.now },
  },
  {
    toJSON: {
      transform(_doc, ret) {
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

couponUsageSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('coupon_usages');
  next();
});

module.exports = mongoose.model('CouponUsage', couponUsageSchema);
