import { MongoClient, type Db } from "mongodb";

const DB_NAME = process.env.MONGO_DB_NAME ?? "ashgita";

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

function getMongoUri(): string | null {
  return process.env.MONGO_URI ?? process.env.MONGODB_URI ?? null;
}

export function isMongoConfigured(): boolean {
  return Boolean(getMongoUri());
}

async function getClient(): Promise<MongoClient> {
  const uri = getMongoUri();
  if (!uri) {
    throw new Error("MONGO_URI or MONGODB_URI is not configured");
  }

  if (process.env.NODE_ENV === "development") {
    if (!global._mongoClientPromise) {
      const client = new MongoClient(uri);
      global._mongoClientPromise = client.connect();
    }
    return global._mongoClientPromise;
  }

  const client = new MongoClient(uri);
  return client.connect();
}

export async function getDb(): Promise<Db> {
  const client = await getClient();
  return client.db(DB_NAME);
}
