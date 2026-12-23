import "server-only";
import { prisma } from "@/lib/db/prisma";
import { isStateLocked, nextAttemptState, type Limit } from "./rate-limit-core";

export async function isLocked(key: string): Promise<boolean> {
  const row = await prisma.loginAttempt.findUnique({ where: { key } });
  return isStateLocked(row, new Date());
}

export async function recordFailure(key: string, limit: Limit): Promise<void> {
  const now = new Date();
  const prev = await prisma.loginAttempt.findUnique({ where: { key } });
  const next = nextAttemptState(prev, now, limit);
  await prisma.loginAttempt.upsert({
    where: { key },
    create: { key, ...next },
    update: next,
  });
}

export async function clearAttempts(key: string): Promise<void> {
  await prisma.loginAttempt.deleteMany({ where: { key } });
}
