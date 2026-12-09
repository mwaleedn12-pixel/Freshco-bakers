const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const auditLogSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    user_id: { type: Number, default: null },
    action: { type: String, required: true },
    entity_type: { type: String, required: true },
    entity_id: { type: Number, default: null },
    old_data: { type: mongoose.Schema.Types.Mixed, default: null },
    new_data: { type: mongoose.Schema.Types.Mixed, default: null },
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

auditLogSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('audit_logs');
  next();
});

module.exports = mongoose.model('AuditLog', auditLogSchema);
