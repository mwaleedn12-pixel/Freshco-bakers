const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const wishlistItemSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    product_id: { type: Number, required: true },
  },
  { _id: false }
);

const wishlistSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    customer_id: { type: Number, required: true, unique: true, index: true },
    items: { type: [wishlistItemSchema], default: [] },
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

wishlistSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('wishlists');
  next();
});

module.exports = mongoose.model('Wishlist', wishlistSchema);
