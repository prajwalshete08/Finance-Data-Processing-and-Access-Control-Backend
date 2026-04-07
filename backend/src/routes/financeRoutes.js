import express from 'express';
import {
  createRecord,
  getRecords,
  getRecordById,
  getHolderBalance,
  updateRecord,
  deleteRecord,
  restoreRecord,
  getFinanceInsights,
} from '../controllers/financeController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/insights', restrictTo('analyst'), getFinanceInsights);

router.get('/account-balance/:userId', restrictTo('admin'), getHolderBalance);

router
  .route('/')
  .get(restrictTo('viewer', 'admin'), getRecords)
  .post(restrictTo('admin'), createRecord);

router.patch('/:id/restore', restrictTo('admin'), restoreRecord);

router.get('/:id', restrictTo('viewer', 'admin'), getRecordById);

router
  .route('/:id')
  .put(restrictTo('admin'), updateRecord)
  .delete(restrictTo('admin'), deleteRecord);

export default router;
