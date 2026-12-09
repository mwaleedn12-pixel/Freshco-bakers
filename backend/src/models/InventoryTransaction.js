const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const inventoryTransactionSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    product_id: { type: Number, required: true, index: true },
    branch_id: { type: Number, required: true, index: true },
    type: {
      type: String,
      enum: ['PURCHASE', 'SALE', 'ADJUSTMENT', 'WASTE', 'RETURN', 'TRANSFER_IN', 'TRANSFER_OUT'],
      required: true,
    },
    quantity: { type: Number, required: true },
    reference_type: { type: String, default: null },
    reference_id: { type: Number, default: null },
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

inventoryTransactionSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('inventory_transactions');
  next();
});

module.exports = mongoose.model('InventoryTransaction', inventoryTransactionSchema);
