import mongoose from 'mongoose';
export default async function connectDB(uri){if(!uri) throw new Error('MONGO_URI is required'); await mongoose.connect(uri); console.log('MongoDB connected');}