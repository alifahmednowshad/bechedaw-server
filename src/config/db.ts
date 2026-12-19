import mongoose from "mongoose";

const g = global as unknown as {
  mongooseCache?: { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
};
const cache = (g.mongooseCache ??= { conn: null, promise: null });

export async function connectDB() {
  if (cache.conn) return cache.conn;
  cache.promise ??= mongoose.connect(process.env.MONGODB_URI as string, {
    bufferCommands: false,
  });
  cache.conn = await cache.promise;
  return cache.conn;
}