const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const productImageSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    image_url: { type: String, required: true },
    sort_order: { type: Number, default: 0 },
    is_primary: { type: Boolean, default: false },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    sku: { type: String, required: true, unique: true, trim: true },
    barcode: { type: String, unique: true, sparse: true, trim: true },
    category_id: { type: Number, default: null, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    sale_price: { type: Number, default: null },
    cost_price: { type: Number, default: null },
    is_featured: { type: Boolean, default: false },
    is_available: { type: Boolean, default: true },
    track_inventory: { type: Boolean, default: true },
    status: { type: String, enum: ['active', 'inactive', 'archived'], default: 'active', index: true },
    images: { type: [productImageSchema], default: [] },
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

productSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('products');
  next();
});

module.exports = mongoose.model('Product', productSchema);
