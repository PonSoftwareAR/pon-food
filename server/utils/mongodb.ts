import { MongoClient } from 'mongodb';

let clientPromise: Promise<MongoClient> | null = null;

export async function getMongoClient() {
  const config = useRuntimeConfig();

  if (!config.mongodbUri) {
    throw new Error('Missing NUXT_MONGODB_URI configuration');
  }

  if (!clientPromise) {
    const client = new MongoClient(config.mongodbUri);

    clientPromise = client.connect().catch((error) => {
      clientPromise = null;
      throw error;
    });
  }

  return clientPromise;
}

export async function getDatabase() {
  const client = await getMongoClient();

  return client.db();
}
