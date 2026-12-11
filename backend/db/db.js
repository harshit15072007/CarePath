const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('node:path');

dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

const connectDB = async () => {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is missing. Add it to the project .env file.');
  try {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  } catch {
    throw new Error('Failed to connect to MongoDB. Check MONGODB_URI and database network access.');
  }
  console.log('MongoDB connected');
};

module.exports = connectDB;
