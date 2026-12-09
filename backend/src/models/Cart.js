const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const cartItemSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    product_id: { type: Number, required: true },
    quantity: { type: Number, required: true, min: 1, default: 1 },
    unit_price: { type: Number, required: true },
  },
  { _id: false }
);

const cartSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    customer_id: { type: Number, required: true, unique: true, index: true },
    items: { type: [cartItemSchema], default: [] },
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

cartSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('carts');
  next();
});

module.exports = mongoose.model('Cart', cartSchema);
