const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const notificationSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    user_id: { type: Number, default: null, index: true },
    title: { type: String, required: true },
    message: { type: String, default: '' },
    type: { type: String, default: 'general' },
    is_read: { type: Boolean, default: false },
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

notificationSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('notifications');
  next();
});

module.exports = mongoose.model('Notification', notificationSchema);
