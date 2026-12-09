const mongoose = require('mongoose');
const { getNextId } = require('./Counter');

const expenseSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, index: true },
    branch_id: { type: Number, default: null, index: true },
    category: { type: String, required: true },
    description: { type: String, default: null },
    amount: { type: Number, required: true },
    expense_date: { type: String, required: true },
    created_by: { type: Number, default: null },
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

expenseSchema.pre('save', async function (next) {
  if (!this.id) this.id = await getNextId('expenses');
  next();
});

module.exports = mongoose.model('Expense', expenseSchema);
