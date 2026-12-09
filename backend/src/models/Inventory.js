const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const inventorySchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    product_id: { type: Number, required: true },
    branch_id: { type: Number, required: true },
    quantity: { type: Number, default: 0 },
    reserved_quantity: { type: Number, default: 0 },
    minimum_quantity: { type: Number, default: 0 },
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

inventorySchema.index({ product_id: 1, branch_id: 1 }, { unique: true });

inventorySchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('inventory');
  next();
});

module.exports = mongoose.model('Inventory', inventorySchema);
