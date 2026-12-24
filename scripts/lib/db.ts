import mongoose from "mongoose";

export class ScriptDatabaseError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ScriptDatabaseError";
  }
}

/** اتصال اسکریپت‌های Node به MongoDB (بدون server-only و بدون import از لایه Next). */
export async function connectScriptDb(uri: string): Promise<typeof mongoose> {
  try {
    await mongoose.connect(uri, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 5_000,
      connectTimeoutMS: 5_000,
      maxPoolSize: 5,
    });
    await mongoose.connection.db?.admin().ping();
    return mongoose;
  } catch (err) {
    throw new ScriptDatabaseError(
      "Failed to connect to MongoDB. Make sure the MongoDB service (Community Edition, standalone mode) is running on 127.0.0.1:27017.",
      { cause: err },
    );
  }
}

export async function disconnectScriptDb(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export async function getServerInfo(): Promise<{ version: string; isReplicaSet: boolean }> {
  const db = mongoose.connection.db;
  if (!db) throw new ScriptDatabaseError("Database connection is not available.");
  const [buildInfo, hello] = await Promise.all([
    db.admin().command({ buildInfo: 1 }) as Promise<{ version?: string }>,
    db.admin().command({ hello: 1 }) as Promise<{ setName?: string }>,
  ]);
  return { version: buildInfo.version ?? "unknown", isReplicaSet: !!hello.setName };
}
