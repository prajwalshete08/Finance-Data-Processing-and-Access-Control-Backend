import User from '../schemas/user.js';
import asyncHandler from '../utils/asyncHandler.js';
import AppError from '../utils/AppError.js';
import mongoose from 'mongoose';

const ROLES = ['viewer', 'analyst', 'admin'];
const STATUSES = ['active', 'inactive'];
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });

  res.status(200).json({
    status: 'success',
    results: users.length,
    data: { users },
  });
});

export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'viewer', status = 'active' } = req.body;

  if (!name || !String(name).trim()) {
    throw new AppError('Please provide a name.', 400);
  }
  if (!email || !emailRegex.test(String(email).trim().toLowerCase())) {
    throw new AppError('Please provide a valid email address.', 400);
  }
  if (!password || String(password).length < 6) {
    throw new AppError('Password must be at least 6 characters.', 400);
  }
  if (!ROLES.includes(role)) {
    throw new AppError('Invalid role provided.', 400);
  }
  if (!STATUSES.includes(status)) {
    throw new AppError('Invalid status. Use active or inactive.', 400);
  }

  const exists = await User.findOne({ email: String(email).trim().toLowerCase() });
  if (exists) {
    throw new AppError('Email already in use.', 400);
  }

  const user = await User.create({
    name: String(name).trim(),
    email: String(email).trim().toLowerCase(),
    password,
    role,
    status,
  });

  user.password = undefined;
  res.status(201).json({ status: 'success', data: { user } });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;

  if (!ROLES.includes(role)) {
    throw new AppError('Invalid role provided.', 400);
  }

  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError('Invalid user id.', 400);
  }

  const target = await User.findById(req.params.id);
  if (!target) {
    throw new AppError('No user found with that ID.', 404);
  }

  if (target.role === 'admin' && role !== 'admin') {
    const adminCount = await User.countDocuments({ role: 'admin', status: 'active' });
    if (adminCount <= 1) {
      throw new AppError('Cannot remove the last active administrator.', 400);
    }
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true, runValidators: true }
  ).select('-password');

  res.status(200).json({
    status: 'success',
    data: { user: updatedUser },
  });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  if (!STATUSES.includes(status)) {
    throw new AppError('Invalid status. Use active or inactive.', 400);
  }

  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError('Invalid user id.', 400);
  }

  const target = await User.findById(req.params.id);
  if (!target) {
    throw new AppError('No user found with that ID.', 404);
  }

  if (String(target._id) === String(req.user._id) && status === 'inactive') {
    throw new AppError('You cannot deactivate your own account.', 400);
  }

  if (target.role === 'admin' && status === 'inactive') {
    const adminCount = await User.countDocuments({ role: 'admin', status: 'active' });
    if (adminCount <= 1) {
      throw new AppError('Cannot deactivate the last active administrator.', 400);
    }
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  ).select('-password');

  res.status(200).json({
    status: 'success',
    data: { user: updatedUser },
  });
});

export const deleteUser = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError('Invalid user id.', 400);
  }

  if (String(req.params.id) === String(req.user._id)) {
    throw new AppError('You cannot delete your own account.', 400);
  }

  const target = await User.findById(req.params.id);
  if (!target) {
    throw new AppError('No user found with that ID.', 404);
  }

  if (target.role === 'admin') {
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount <= 1) {
      throw new AppError('Cannot delete the last administrator.', 400);
    }
  }

  await User.findByIdAndDelete(req.params.id);
  res.status(204).send();
});
