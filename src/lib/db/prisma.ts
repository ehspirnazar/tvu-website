import "server-only";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient(): PrismaClient {
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    throw new Error("متغیر محیطی DATABASE_URL تنظیم نشده است. فایل .env را بررسی کنید.");
  }
  if (!/^mongodb(\+srv)?:\/\//.test(raw)) {
    throw new Error("DATABASE_URL باید یک نشانی معتبر MongoDB (mongodb:// یا mongodb+srv://) باشد.");
  }
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

export const prisma: PrismaClient = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

export type Tx = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;
