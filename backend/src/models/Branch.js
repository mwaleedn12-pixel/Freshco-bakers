const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const branchSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 150 },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 20 },
    address: { type: String, default: null },
    city: { type: String, default: null },
    phone: { type: String, default: null },
    opening_time: { type: String, default: '08:00' },
    closing_time: { type: String, default: '23:00' },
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

branchSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('branches');
  next();
});

module.exports = mongoose.model('Branch', branchSchema);
