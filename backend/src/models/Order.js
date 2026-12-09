const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const orderItemSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    product_id: { type: Number, default: null },
    product_name: { type: String, required: true },
    unit_price: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1 },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true },
  },
  { _id: false }
);

const orderStatusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    changed_by: { type: Number, default: null },
    note: { type: String, default: null },
    created_at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    order_number: { type: String, required: true, unique: true, index: true },
    customer_id: { type: Number, default: null, index: true },
    customer_name: { type: String, default: null },
    customer_phone: { type: String, default: null },
    customer_email: { type: String, default: null },
    branch_id: { type: Number, default: null, index: true },
    order_source: {
      type: String,
      enum: ['WEBSITE', 'POS', 'PHONE', 'WHATSAPP'],
      default: 'WEBSITE',
    },
    order_type: {
      type: String,
      enum: ['DELIVERY', 'PICKUP'],
      default: 'PICKUP',
    },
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
        'RETURNED',
        'REFUNDED',
      ],
      default: 'PENDING',
      index: true,
    },
    payment_status: {
      type: String,
      enum: ['UNPAID', 'PAID', 'PARTIALLY_PAID', 'REFUNDED', 'FAILED'],
      default: 'UNPAID',
    },
    payment_method: {
      type: String,
      enum: ['CASH', 'CARD', 'ONLINE', 'WALLET', 'COD'],
      default: 'CASH',
    },
    subtotal: { type: Number, default: 0 },
    discount_total: { type: Number, default: 0 },
    tax_total: { type: Number, default: 0 },
    delivery_fee: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    address_id: { type: Number, default: null },
    delivery_address: { type: String, default: null },
    scheduled_at: { type: String, default: null },
    notes: { type: String, default: null },
    receipt_filename: { type: String, default: null },
    has_receipt: { type: Boolean, default: false },
    items: { type: [orderItemSchema], default: [] },
    status_history: { type: [orderStatusHistorySchema], default: [] },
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

orderSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('orders');
  next();
});

module.exports = mongoose.model('Order', orderSchema);
