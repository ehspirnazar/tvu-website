import "server-only";
import { connectDB } from "@/lib/db/mongoose";
import { LoginAttempt } from "@/models";
import { isStateLocked, nextAttemptState, type AttemptState, type Limit } from "./rate-limit-core";

async function readState(key: string): Promise<AttemptState | null> {
  const row = await LoginAttempt.findById(key)
    .select("count firstAttemptAt lockedUntil")
    .lean<AttemptState | null>();
  return row ? { count: row.count, firstAttemptAt: row.firstAttemptAt, lockedUntil: row.lockedUntil ?? null } : null;
}

export async function isLocked(key: string): Promise<boolean> {
  await connectDB();
  return isStateLocked(await readState(key), new Date());
}

export async function recordFailure(key: string, limit: Limit): Promise<void> {
  await connectDB();
  const now = new Date();
  const prev = await readState(key);
  const next = nextAttemptState(prev, now, limit);
  await LoginAttempt.updateOne(
    { _id: key },
    { $set: { count: next.count, firstAttemptAt: next.firstAttemptAt, lockedUntil: next.lockedUntil } },
    { upsert: true },
  );
}

export async function clearAttempts(key: string): Promise<void> {
  await connectDB();
  await LoginAttempt.deleteOne({ _id: key });
}
