const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const customCakeRequestSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    customer_id: { type: Number, required: true, index: true },
    order_id: { type: Number, default: null },
    order_number: { type: String, default: null, index: true },
    customer_name: { type: String, default: null },
    customer_phone: { type: String, default: null },
    order_type: { type: String, enum: ['DELIVERY', 'PICKUP'], default: 'DELIVERY' },
    delivery_address: { type: String, default: null },
    payment_method: {
      type: String,
      enum: ['CASH', 'CARD', 'ONLINE', 'WALLET', 'COD'],
      default: 'COD',
    },
    payment_status: {
      type: String,
      enum: ['UNPAID', 'PAID', 'PARTIALLY_PAID', 'REFUNDED', 'FAILED'],
      default: 'UNPAID',
    },
    receipt_filename: { type: String, default: null },
    has_receipt: { type: Boolean, default: false },
    type: { type: String, default: 'Custom Cake' },
    flavour: { type: String, default: '' },
    size: { type: String, default: '' },
    cream: { type: String, default: '' },
    theme: { type: String, default: '' },
    message: { type: String, default: '' },
    reference_image: { type: String, default: null },
    requested_date: { type: String, default: null },
    cake_price: { type: Number, default: 0 },
    delivery_fee: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    quote_amount: { type: Number, default: null },
    status: {
      type: String,
      enum: [
        'PENDING',
        'CONFIRMED',
        'PREPARING',
        'READY',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
        'PICKED_UP',
        'CANCELLED',
        'pending',
        'quoted',
        'accepted',
        'in_progress',
        'done',
        'rejected',
        'cancelled',
      ],
      default: 'PENDING',
    },
    notes: { type: String, default: null },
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

customCakeRequestSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('custom_cake_requests');
  next();
});

module.exports = mongoose.model('CustomCakeRequest', customCakeRequestSchema);
