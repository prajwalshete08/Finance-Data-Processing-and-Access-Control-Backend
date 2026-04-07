import jwt from 'jsonwebtoken';
import User from '../schemas/user.js';

export const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        status: 'error',
        message: 'You are not logged in. Please log in to get access.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (e) {
      const msg =
        e.name === 'TokenExpiredError' ? 'Token expired. Please log in again.' : 'Invalid token.';
      return res.status(401).json({ status: 'error', message: msg });
    }

    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return res.status(401).json({
        status: 'error',
        message: 'The user belonging to this token no longer exists.',
      });
    }

    if (currentUser.status !== 'active') {
      return res.status(403).json({
        status: 'error',
        message: 'Account is inactive. Contact an administrator.',
      });
    }

    req.user = currentUser;
    next();
  } catch (error) {
    res.status(401).json({ status: 'error', message: 'Authentication failed.' });
  }
};

export const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        status: 'error',
        message: 'You do not have permission to perform this action.',
      });
    }
    next();
  };
};
