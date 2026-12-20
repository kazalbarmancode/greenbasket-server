
import { MongoClient, Db, ClientSession } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URI;
const DB_NAME = process.env.DB_NAME || "greenbasket";

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI is missing from environment variables");
}

const client = new MongoClient(MONGODB_URI);

let database: Db;

export const connectDB = async (): Promise<Db> => {
  try {
    await client.connect();

    database = client.db(DB_NAME);

    console.log("MongoDB connected successfully!");
    console.log(`Database: ${DB_NAME}`);

    return database;
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    throw error;
  }
};

export const getDB = (): Db => {
  if (!database) {
    throw new Error("Database is not connected yet!");
  }

  return database;
};

// Start MongoDB transaction session
export const getMongoSession = (): ClientSession => {
  return client.startSession();
};
