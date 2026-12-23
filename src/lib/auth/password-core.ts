import { hash, verify } from "@node-rs/argon2";

/** Argon2id (algorithm = 2) با پارامترهای توصیه‌شده OWASP: 19 MiB، ۲ تکرار، ۱ رشته. */
const OPTIONS = { algorithm: 2, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export function hashPassword(plain: string): Promise<string> {
  return hash(plain, OPTIONS);
}

export async function verifyPassword(passwordHash: string, plain: string): Promise<boolean> {
  try {
    return await verify(passwordHash, plain);
  } catch {
    return false;
  }
}
