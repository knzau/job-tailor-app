import mongoose from "mongoose";

export async function connectDatabase(uri: string): Promise<void> {
  if (!uri) {
    throw new Error("MongoDB URI is required. Please set DATABASE_URL in your .env file.");
  }

  try {
    await mongoose.connect(uri);
    console.log("Connected to MongoDB successfully");
  } catch (error) {
    console.error("Failed to connect to MongoDB:", error);
    throw error;
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  console.log("Disconnected from MongoDB");
}
