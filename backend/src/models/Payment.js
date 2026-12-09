const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const paymentSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    order_id: { type: Number, required: true, index: true },
    method: { type: String, enum: ['CASH', 'CARD', 'ONLINE', 'WALLET'], required: true },
    transaction_reference: { type: String, default: null },
    amount: { type: Number, required: true },
    status: {
      type: String,
      enum: ['UNPAID', 'PAID', 'PARTIALLY_PAID', 'REFUNDED', 'FAILED'],
      default: 'UNPAID',
    },
    paid_at: { type: String, default: null },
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

paymentSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('payments');
  next();
});

module.exports = mongoose.model('Payment', paymentSchema);
