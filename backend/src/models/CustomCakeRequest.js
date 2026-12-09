const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const customCakeRequestSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    customer_id: { type: Number, required: true, index: true },
    type: { type: String, default: 'Custom Cake' },
    flavour: { type: String, default: '' },
    size: { type: String, default: '' },
    cream: { type: String, default: '' },
    theme: { type: String, default: '' },
    message: { type: String, default: '' },
    reference_image: { type: String, default: null },
    requested_date: { type: String, default: null },
    quote_amount: { type: Number, default: null },
    status: {
      type: String,
      enum: ['pending', 'quoted', 'accepted', 'in_progress', 'done', 'rejected', 'cancelled'],
      default: 'pending',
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
