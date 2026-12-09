const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const userSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 150 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    phone: { type: String, trim: true, maxlength: 30, default: null },
    password_hash: { type: String, required: true },
    role: {
      type: String,
      enum: ['customer', 'cashier', 'manager', 'admin', 'owner'],
      default: 'customer',
      index: true,
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
      default: 'active',
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: {
      transform(_doc, ret) {
        delete ret._id;
        delete ret.__v;
        delete ret.password_hash;
        return ret;
      },
    },
  }
);

userSchema.pre('save', async function (next) {
  if (!this.id) {
    this.id = await getNextId('users');
  }
  next();
});

module.exports = mongoose.model('User', userSchema);
