import mongoose from 'mongoose';
import FinancialRecord from '../schemas/financialRecord.js';
import AppError from '../utils/AppError.js';

/**
 * Net balance = sum(income) − sum(expense) for active (non–soft-deleted) records.
 * Optionally exclude one record (used when editing or moving an expense).
 */
export async function getNetBalance(userId, { excludeRecordId } = {}) {
  const uid = new mongoose.Types.ObjectId(userId);
  const match = { userId: uid, isDeleted: false };
  if (excludeRecordId) {
    match._id = { $ne: new mongoose.Types.ObjectId(excludeRecordId) };
  }

  const [row] = await FinancialRecord.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        income: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
        expense: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
      },
    },
  ]);

  if (!row) return 0;
  return row.income - row.expense;
}

export async function assertExpenseAllowed(userId, expenseAmount, { excludeRecordId } = {}) {
  if (expenseAmount <= 0 || !Number.isFinite(expenseAmount)) {
    throw new AppError('Expense amount must be a positive finite number.', 400);
  }
  const available = await getNetBalance(userId, { excludeRecordId });
  if (expenseAmount > available) {
    throw new AppError(
      `Insufficient account balance for this account holder. Available: ${available.toFixed(2)}, required: ${expenseAmount.toFixed(2)}.`,
      400
    );
  }
}
