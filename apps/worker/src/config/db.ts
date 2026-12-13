import mongoose from 'mongoose';
import { env } from './env';
import dns from "node:dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);``
export async function connectDB(): Promise<void> {
  try {
    await mongoose.connect(env.MONGODB_URI);
    console.log('✅ Worker MongoDB connected');
  } catch (err) {
    console.error('❌ Worker MongoDB connection error:', err);
    process.exit(1);
  }
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}
