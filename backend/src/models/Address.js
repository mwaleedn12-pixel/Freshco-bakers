const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const addressSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    user_id: { type: Number, required: true, index: true },
    label: { type: String, default: null },
    line1: { type: String, required: true },
    line2: { type: String, default: null },
    city: { type: String, default: null },
    state: { type: String, default: null },
    postal_code: { type: String, default: null },
    country: { type: String, default: 'Pakistan' },
    latitude: { type: Number, default: null },
    longitude: { type: Number, default: null },
    is_default: { type: Boolean, default: false },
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

addressSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('addresses');
  next();
});

module.exports = mongoose.model('Address', addressSchema);
