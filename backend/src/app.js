import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import authRoutes from './routes/authRoutes.js';
import financeRoutes from './routes/financeRoutes.js';
import userRoutes from './routes/userRoutes.js';

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'success', message: 'API is running smoothly.' });
});

app.use('/api/auth', authRoutes);
app.use('/api/finance', financeRoutes);
app.use('/api/users', userRoutes);

app.use((req, res) => {
  res.status(404).json({ status: 'error', message: `Cannot ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
  if (err.code === 11000) {
    return res.status(400).json({
      status: 'error',
      message: 'A record with that unique value already exists.',
    });
  }
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {})
      .map((e) => e.message)
      .join(' ');
    return res.status(400).json({ status: 'error', message: messages || err.message });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ status: 'error', message: 'Invalid id format.' });
  }
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  if (process.env.NODE_ENV !== 'production' && statusCode === 500) {
    console.error(err);
  }
  res.status(statusCode).json({
    status: 'error',
    message,
  });
});

export default app;