const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const settingSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    key: { type: String, required: true, unique: true, trim: true },
    value: { type: mongoose.Schema.Types.Mixed, default: null },
    category: { type: String, default: 'general' },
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

settingSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('settings');
  next();
});

module.exports = mongoose.model('Setting', settingSchema);
