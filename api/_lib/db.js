import { MongoClient } from 'mongodb';

let cachedClientPromise = globalThis._mongoClientPromise;

export async function getDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not set.');
  }

  if (!cachedClientPromise) {
    const client = new MongoClient(uri);
    cachedClientPromise = client.connect();
    globalThis._mongoClientPromise = cachedClientPromise;
  }

  const client = await cachedClientPromise;
  return client.db();
}
