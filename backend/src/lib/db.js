import mongoose from 'mongoose'

export async function connectDb(uri) {
  mongoose.set('strictQuery', true)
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
