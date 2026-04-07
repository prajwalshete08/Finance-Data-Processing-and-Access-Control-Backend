import mongoose from 'mongoose';
import FinancialRecord from '../schemas/financialRecord.js';
import User from '../schemas/user.js';
import asyncHandler from '../utils/asyncHandler.js';
import AppError from '../utils/AppError.js';
import { parsePagination, parseDateRange, optionalObjectId } from '../utils/parseQuery.js';
import { getAggregatedDashboard } from '../services/financeAnalyticsService.js';
import { assertExpenseAllowed, getNetBalance } from '../services/accountBalanceService.js';

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function applyDeletedFilter(q, req) {
  const del = req.query.deleted;
  if (req.user.role !== 'admin') {
    q.isDeleted = false;
    return;
  }
  if (del === 'only') q.isDeleted = true;
  else if (del === 'all') {
    /* no isDeleted filter */
  } else q.isDeleted = false;
}

function buildListFilter(req) {
  const q = {};
  applyDeletedFilter(q, req);

  if (req.user.role === 'viewer') {
    q.userId = req.user._id;
  } else if (req.user.role === 'admin') {
    const uid = optionalObjectId(req.query.userId, 'userId');
    if (uid) q.userId = uid;
  }

  if (req.query.type) {
    if (!['income', 'expense'].includes(req.query.type)) {
      throw new AppError('Invalid type filter. Use income or expense.', 400);
    }
    q.type = req.query.type;
  }

  if (req.query.category && String(req.query.category).trim()) {
    q.category = new RegExp(`^${escapeRegex(String(req.query.category).trim())}$`, 'i');
  }

  const { dateFrom, dateTo } = parseDateRange(req.query);
  if (dateFrom || dateTo) {
    q.date = {};
    if (dateFrom) q.date.$gte = dateFrom;
    if (dateTo) q.date.$lte = dateTo;
  }

  const search = req.query.search && String(req.query.search).trim();
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    q.$or = [{ title: rx }, { notes: rx }, { category: rx }];
  }

  return q;
}

function buildAnalyticsMatch(req) {
  const q = { isDeleted: false };

  const { dateFrom, dateTo } = parseDateRange(req.query);
  if (dateFrom || dateTo) {
    q.date = {};
    if (dateFrom) q.date.$gte = dateFrom;
    if (dateTo) q.date.$lte = dateTo;
  }

  return q;
}

async function assertCanAccessRecord(req, record) {
  if (!record) throw new AppError('No record found with that ID.', 404);
  if (req.user.role === 'admin') return;
  if (req.user.role === 'viewer' && String(record.userId) === String(req.user._id)) return;
  throw new AppError('You do not have permission to access this record.', 403);
}

const ALLOWED_UPDATE_FIELDS = ['title', 'notes', 'amount', 'type', 'category', 'date'];

export const createRecord = asyncHandler(async (req, res) => {
  const { title, amount, type, category, date, notes, userId: bodyUserId } = req.body;

  if (!title || amount === undefined || !type || !category) {
    throw new AppError('Please provide title, amount, type, and category.', 400);
  }

  if (bodyUserId === undefined || bodyUserId === null || String(bodyUserId).trim() === '') {
    throw new AppError(
      'Account holder userId is required. Each transaction must be posted to a specific user account.',
      400
    );
  }

  const recordOwnerId = optionalObjectId(bodyUserId, 'userId');
  const holder = await User.findById(recordOwnerId);
  if (!holder) {
    throw new AppError('Account holder user does not exist.', 400);
  }

  const numAmount = Number(amount);
  if (type === 'expense') {
    await assertExpenseAllowed(recordOwnerId, numAmount);
  }

  const payload = {
    userId: recordOwnerId,
    title: String(title).trim(),
    amount: numAmount,
    type,
    category: String(category).trim(),
    notes: notes !== undefined ? String(notes).trim() : '',
  };
  if (date !== undefined && date !== null && date !== '') {
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) throw new AppError('Invalid date value.', 400);
    payload.date = d;
  }

  const newRecord = await FinancialRecord.create(payload);
  const populated = await FinancialRecord.findById(newRecord._id).populate('userId', 'name email role');

  res.status(201).json({ status: 'success', data: { record: populated } });
});

export const getHolderBalance = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.userId)) {
    throw new AppError('Invalid user id.', 400);
  }
  const holder = await User.findById(req.params.userId);
  if (!holder) {
    throw new AppError('User not found.', 404);
  }

  let excludeRecordId;
  const ex = req.query.excludeRecordId;
  if (ex && mongoose.isValidObjectId(ex)) {
    const rec = await FinancialRecord.findById(ex).select('userId');
    if (rec && String(rec.userId) === String(req.params.userId)) {
      excludeRecordId = ex;
    }
  }

  const balance = await getNetBalance(req.params.userId, excludeRecordId ? { excludeRecordId } : {});
  res.status(200).json({
    status: 'success',
    data: { userId: req.params.userId, balance },
  });
});

export const getRecords = asyncHandler(async (req, res) => {
  const filter = buildListFilter(req);
  const { page, limit, skip } = parsePagination(req.query);

  const [records, total] = await Promise.all([
    FinancialRecord.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('userId', 'name email role'),
    FinancialRecord.countDocuments(filter),
  ]);

  res.status(200).json({
    status: 'success',
    results: records.length,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 0,
    },
    data: { records },
  });
});

export const getRecordById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError('Invalid record id.', 400);
  }
  const record = await FinancialRecord.findById(req.params.id).populate('userId', 'name email role');
  await assertCanAccessRecord(req, record);
  if (record.isDeleted && req.user.role !== 'admin') {
    throw new AppError('No record found with that ID.', 404);
  }

  res.status(200).json({ status: 'success', data: { record } });
});

export const updateRecord = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError('Invalid record id.', 400);
  }

  const existing = await FinancialRecord.findById(req.params.id);
  await assertCanAccessRecord(req, existing);
  if (existing.isDeleted) {
    throw new AppError('Cannot update a deleted record. Restore it first.', 400);
  }

  const updates = {};
  for (const key of ALLOWED_UPDATE_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(req.body, key)) updates[key] = req.body[key];
  }

  if (updates.amount !== undefined) {
    updates.amount = Number(updates.amount);
  }
  if (updates.date !== undefined && updates.date !== null && updates.date !== '') {
    const d = new Date(updates.date);
    if (Number.isNaN(d.getTime())) throw new AppError('Invalid date value.', 400);
    updates.date = d;
  }
  if (updates.title !== undefined) updates.title = String(updates.title).trim();
  if (updates.category !== undefined) updates.category = String(updates.category).trim();
  if (updates.notes !== undefined) updates.notes = String(updates.notes).trim();
  if (updates.type !== undefined && !['income', 'expense'].includes(updates.type)) {
    throw new AppError('Invalid type. Use income or expense.', 400);
  }

  if (req.user.role === 'admin' && req.body.userId) {
    const uid = optionalObjectId(req.body.userId, 'userId');
    const exists = await User.findById(uid);
    if (!exists) throw new AppError('Target user does not exist.', 400);
    updates.userId = uid;
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid fields to update.', 400);
  }

  const finalType = updates.type ?? existing.type;
  const finalAmount = updates.amount !== undefined ? Number(updates.amount) : existing.amount;
  const finalUserId = updates.userId ?? existing.userId;

  if (finalType === 'expense') {
    const userChanged =
      updates.userId !== undefined && String(updates.userId) !== String(existing.userId);
    if (userChanged) {
      await assertExpenseAllowed(finalUserId, finalAmount);
    } else {
      await assertExpenseAllowed(finalUserId, finalAmount, { excludeRecordId: existing._id });
    }
  }

  const updatedRecord = await FinancialRecord.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  }).populate('userId', 'name email role');

  res.status(200).json({ status: 'success', data: { record: updatedRecord } });
});

export const deleteRecord = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError('Invalid record id.', 400);
  }

  const hard = req.query.hard === 'true' && req.user.role === 'admin';
  const record = await FinancialRecord.findById(req.params.id);
  await assertCanAccessRecord(req, record);

  if (hard) {
    await FinancialRecord.findByIdAndDelete(req.params.id);
    return res.status(204).send();
  }

  if (record.isDeleted) {
    return res.status(204).send();
  }

  record.isDeleted = true;
  await record.save();
  res.status(204).send();
});

export const restoreRecord = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError('Invalid record id.', 400);
  }

  const record = await FinancialRecord.findById(req.params.id);
  await assertCanAccessRecord(req, record);

  if (!record.isDeleted) {
    return res.status(200).json({ status: 'success', data: { record } });
  }

  if (record.type === 'expense') {
    await assertExpenseAllowed(record.userId, record.amount);
  }

  record.isDeleted = false;
  await record.save();
  const populated = await FinancialRecord.findById(record._id).populate('userId', 'name email role');
  res.status(200).json({ status: 'success', data: { record: populated } });
});

export const getFinanceInsights = asyncHandler(async (req, res) => {
  const match = buildAnalyticsMatch(req);
  const data = await getAggregatedDashboard(match);
  res.status(200).json({ status: 'success', data });
});
