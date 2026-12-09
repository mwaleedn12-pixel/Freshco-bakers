const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const returnSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    order_id: { type: Number, required: true, index: true },
    order_item_id: { type: Number, default: null },
    quantity: { type: Number, default: 1 },
    reason: { type: String, default: null },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'completed'],
      default: 'completed',
    },
    refund_amount: { type: Number, default: 0 },
    created_by: { type: Number, default: null },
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

returnSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('returns');
  next();
});

module.exports = mongoose.model('Return', returnSchema);
