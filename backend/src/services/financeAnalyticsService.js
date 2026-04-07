import FinancialRecord from '../schemas/financialRecord.js';

function emptyTotals() {
  return {
    totalIncome: 0,
    totalExpense: 0,
    netBalance: 0,
    recordCount: 0,
  };
}

export async function getAggregatedDashboard(match) {
  const baseMatch = { ...match, isDeleted: false };

  const summaryPromise = FinancialRecord.aggregate([
    { $match: baseMatch },
    {
      $group: {
        _id: null,
        totalIncome: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
        totalExpense: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
        recordCount: { $sum: 1 },
      },
    },
  ]);

  const monthlyPromise = FinancialRecord.aggregate([
    { $match: baseMatch },
    {
      $group: {
        _id: {
          y: { $year: '$date' },
          m: { $month: '$date' },
        },
        income: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
        expense: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
      },
    },
    { $sort: { '_id.y': 1, '_id.m': 1 } },
    { $limit: 36 },
  ]);

  const weeklyPromise = FinancialRecord.aggregate([
    { $match: baseMatch },
    {
      $group: {
        _id: {
          y: { $isoWeekYear: '$date' },
          w: { $isoWeek: '$date' },
        },
        income: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
        expense: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
      },
    },
    { $sort: { '_id.y': 1, '_id.w': 1 } },
    { $limit: 52 },
  ]);

  const yearlyPromise = FinancialRecord.aggregate([
    { $match: baseMatch },
    {
      $group: {
        _id: { y: { $year: '$date' } },
        income: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
        expense: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
      },
    },
    { $sort: { '_id.y': 1 } },
    { $limit: 25 },
  ]);

  const incomeByCategoryPromise = FinancialRecord.aggregate([
    { $match: { ...baseMatch, type: 'income' } },
    { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
  ]);

  const expenseByCategoryPromise = FinancialRecord.aggregate([
    { $match: { ...baseMatch, type: 'expense' } },
    { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $sort: { total: -1 } },
  ]);





  const customerTotalsPromise = FinancialRecord.aggregate([
    { $match: baseMatch },
    {
      $group: {
        _id: '$userId',
        totalCredited: { $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] } },
        totalDebited: { $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] } },
        recordCount: { $sum: 1 },
      },
    },
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user',
      },
    },
    { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        userId: '$_id',
        name: '$user.name',
        email: '$user.email',
        totalCredited: 1,
        totalDebited: 1,
        net: { $subtract: ['$totalCredited', '$totalDebited'] },
        recordCount: 1,
      },
    },
    { $sort: { totalCredited: -1 } },
  ]);

  const [
    summaryAgg,
    monthlyRaw,
    weeklyRaw,
    yearlyRaw,
    incomeByCategory,
    expenseByCategory,
    customerTotals,
  ] = await Promise.all([
    summaryPromise,
    monthlyPromise,
    weeklyPromise,
    yearlyPromise,
    customerTotalsPromise,
  ]);




  const s = summaryAgg[0];
  const totals = s
    ? {
        totalIncome: s.totalIncome,
        totalExpense: s.totalExpense,
        netBalance: s.totalIncome - s.totalExpense,
        recordCount: s.recordCount,
      }
    : emptyTotals();

  const monthlyTrends = monthlyRaw.map((row) => ({
    period: `${row._id.y}-${String(row._id.m).padStart(2, '0')}`,
    year: row._id.y,
    month: row._id.m,
    income: row.income,
    expense: row.expense,
    net: row.income - row.expense,
  }));

  const weeklyTrends = weeklyRaw.map((row) => ({
    period: `${row._id.y}-W${String(row._id.w).padStart(2, '0')}`,
    isoWeekYear: row._id.y,
    isoWeek: row._id.w,
    income: row.income,
    expense: row.expense,
    net: row.income - row.expense,
  }));

  const yearlyTrends = yearlyRaw.map((row) => ({
    year: row._id.y,
    income: row.income,
    expense: row.expense,
    net: row.income - row.expense,
  }));

  return {
    totals,
    incomeByCategory,
    expenseByCategory,
    monthlyTrends,
    weeklyTrends,
    yearlyTrends,
    recentActivity: [],
    customerTotals,
  };
}
