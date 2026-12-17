import mongoose from 'mongoose';

const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/quizify';
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`\n[DB ERROR] Could not connect to MongoDB at: ${uri}`);
    console.error(`[DB ERROR] Reason: ${error.message}`);
    console.error(
      '[DB FIX] Start your local MongoDB service OR set a valid MongoDB Atlas MONGO_URI in server/.env\n'
    );
    process.exit(1);
  }
};

export default connectDB;
