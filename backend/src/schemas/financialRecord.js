import mongoose from 'mongoose';

const financialRecordSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'A financial record must belong to a user.'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Please provide a title or description.'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters.'],
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Notes cannot exceed 2000 characters.'],
      default: '',
    },
    amount: {
      type: Number,
      required: [true, 'Please provide the transaction amount.'],
      validate: {
        validator(v) {
          return Number.isFinite(v) && v > 0;
        },
        message: 'Amount must be a finite number greater than 0.',
      },
    },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: [true, 'Record must be either income or expense.'],
    },
    category: {
      type: String,
      required: [true, 'Please provide a category (e.g., Salary, Food, Utilities).'],
      trim: true,
      maxlength: [80, 'Category cannot exceed 80 characters.'],
    },
    date: {
      type: Date,
      default: Date.now,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

financialRecordSchema.index({ userId: 1, date: -1 });
financialRecordSchema.index({ category: 1, type: 1 });

export default mongoose.model('FinancialRecord', financialRecordSchema);
