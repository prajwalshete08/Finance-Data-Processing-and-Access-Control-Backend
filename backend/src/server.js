import dotenv from 'dotenv';
import connectDB from './config/db.js';
import app from './app.js';

// Load environment variables from the .env file in the root folder
dotenv.config();

const PORT = process.env.PORT || 5000;

// Initialize Server
const startServer = async () => {
  try {
    // 1. Connect to the database first
    await connectDB();
    
    // 2. Start listening for incoming HTTP requests
    app.listen(PORT, () => {
      console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();