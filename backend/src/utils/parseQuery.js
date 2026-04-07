import mongoose from 'mongoose';
import AppError from './AppError.js';

const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 20;

export function parsePagination(query) {
  const page = Math.max(1, parseInt(String(query.page || '1'), 10) || 1);
  let limit = parseInt(String(query.limit || String(DEFAULT_PAGE_SIZE)), 10) || DEFAULT_PAGE_SIZE;
  if (Number.isNaN(limit) || limit < 1) limit = DEFAULT_PAGE_SIZE;
  limit = Math.min(limit, MAX_PAGE_SIZE);
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

export function parseDateRange(query) {
  let dateFrom;
  let dateTo;
  if (query.dateFrom) {
    const d = new Date(query.dateFrom);
    if (Number.isNaN(d.getTime())) {
      throw new AppError('Invalid dateFrom. Use an ISO date string.', 400);
    }
    dateFrom = d;
  }
  if (query.dateTo) {
    const d = new Date(query.dateTo);
    if (Number.isNaN(d.getTime())) {
      throw new AppError('Invalid dateTo. Use an ISO date string.', 400);
    }
    dateTo = d;
  }
  if (dateFrom && dateTo && dateFrom > dateTo) {
    throw new AppError('dateFrom must be before or equal to dateTo.', 400);
  }
  return { dateFrom, dateTo };
}

export function optionalObjectId(id, label = 'id') {
  if (id === undefined || id === null || id === '') return null;
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError(`Invalid ${label}.`, 400);
  }
  return new mongoose.Types.ObjectId(id);
}
