const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const reviewSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    customer_id: { type: Number, required: true, index: true },
    product_id: { type: Number, required: true, index: true },
    order_id: { type: Number, default: null },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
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

reviewSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('reviews');
  next();
});

module.exports = mongoose.model('Review', reviewSchema);
