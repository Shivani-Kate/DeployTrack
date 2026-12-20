import mongoose from 'mongoose';

const connectDB = async (uri = process.env.MONGO_URI) => {
  if (!uri) {
    throw new Error('MONGO_URI is not defined in environment variables');
  }
  const conn = await mongoose.connect(uri);
  return conn;
};

export default connectDB;
