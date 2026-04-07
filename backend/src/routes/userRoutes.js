import express from 'express';
import {
  getAllUsers,
  createUser,
  updateUserRole,
  updateUserStatus,
  deleteUser,
} from '../controllers/userController.js';
import { protect, restrictTo } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.use(restrictTo('admin'));

router.route('/').get(getAllUsers).post(createUser);

router.patch('/:id/status', updateUserStatus);

router.route('/:id').patch(updateUserRole).delete(deleteUser);

export default router;
