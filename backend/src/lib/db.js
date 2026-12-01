import mongoose from 'mongoose'

export async function connectDb(uri) {
  mongoose.set('strictQuery', true)
  // Serverless (Vercel) re-invokes this on a warm instance that may already be connected.
  if (mongoose.connection.readyState === 1) return mongoose.connection
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 })
  const hello = await mongoose.connection.db.admin().command({ hello: 1 })
  if (!hello.setName) {
    throw new Error('MongoDB is not a replica set. Transactions need a replica set (see docs/PROJECT-PLAN.md).')
  }
  return mongoose.connection
}

export async function disconnectDb() {
  await mongoose.disconnect()
}
