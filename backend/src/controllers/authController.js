import jwt from 'jsonwebtoken';
import User from '../schemas/user.js';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !String(name).trim()) {
    throw new AppError('Please provide your name.', 400);
  }
  if (!email || !emailRegex.test(String(email).trim().toLowerCase())) {
    throw new AppError('Please provide a valid email address.', 400);
  }
  if (!password || String(password).length < 6) {
    throw new AppError('Password must be at least 6 characters.', 400);
  }

  const existingUser = await User.findOne({ email: String(email).trim().toLowerCase() });
  if (existingUser) {
    throw new AppError('Email already in use.', 400);
  }

  const newUser = await User.create({
    name: String(name).trim(),
    email: String(email).trim().toLowerCase(),
    password,
    role: 'viewer',
    status: 'active',
  });

  newUser.password = undefined;

  const token = generateToken(newUser._id);
  res.status(201).json({
    status: 'success',
    token,
    data: { user: newUser },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Please provide email and password.', 400);
  }

  const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('+password');

  if (!user || !(await user.comparePassword(password, user.password))) {
    throw new AppError('Incorrect email or password.', 401);
  }

  if (user.status === 'inactive') {
    throw new AppError('Account is inactive.', 403);
  }

  user.password = undefined;
  const token = generateToken(user._id);

  res.status(200).json({
    status: 'success',
    token,
    data: { user },
  });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('-password');
  if (!user) {
    throw new AppError('User not found.', 401);
  }
  res.status(200).json({ status: 'success', data: { user } });
});
