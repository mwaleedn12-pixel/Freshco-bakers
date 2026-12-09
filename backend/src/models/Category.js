const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const categorySchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    parent_id: { type: Number, default: null },
    sort_order: { type: Number, default: 0 },
    status: { type: String, enum: ['active', 'inactive'], default: 'active' },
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

categorySchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('categories');
  next();
});

module.exports = mongoose.model('Category', categorySchema);
