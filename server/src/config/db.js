import mongoose from 'mongoose';

export default async function connectDB(uri) {
  if (!uri) throw new Error('MONGO_URI is required');
  const cleanUri = uri.trim().replace(/^["']|["']$/g, '');
  await mongoose.connect(cleanUri, {
    serverSelectionTimeoutMS: 20000,
  });
  console.log('MongoDB connected');
}
