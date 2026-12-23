import "server-only";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/db/prisma";
import { writeAudit } from "@/lib/audit";
import { loginSchema } from "@/lib/validations/auth";
import { getClientIp } from "@/lib/utils/ip";
import { authConfig } from "./config";
import { burnVerify, verifyPassword } from "./password";
import { clearAttempts, isLocked, recordFailure } from "./rate-limit";
import { LOGIN_LIMITS } from "./rate-limit-core";

class LockedError extends CredentialsSignin {
  code = "locked";
}

export function identifierKey(identifier: string): string {
  return `login:id:${identifier.trim().toLowerCase()}`;
}
export function ipKey(ip: string | null): string {
  return `login:ip:${ip ?? "unknown"}`;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { identifier: {}, password: {} },
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;
        const { identifier, password } = parsed.data;

        const ip = getClientIp(request.headers);
        const idKey = identifierKey(identifier);
        const ipk = ipKey(ip);

        if ((await isLocked(idKey)) || (await isLocked(ipk))) {
          throw new LockedError();
        }

        const normalized = identifier.trim().toLowerCase();
        const user = await prisma.adminUser.findFirst({
          where: { OR: [{ username: normalized }, { email: normalized }] },
        });

        const valid = user ? await verifyPassword(user.passwordHash, password) : (await burnVerify(password), false);

        if (!user || !valid || user.role !== "ADMIN") {
          await recordFailure(idKey, LOGIN_LIMITS.identifier);
          await recordFailure(ipk, LOGIN_LIMITS.ip);
          return null;
        }

        await clearAttempts(idKey);
        await prisma.$transaction(async (tx) => {
          await tx.adminUser.update({
            where: { id: user.id },
            data: { previousLoginAt: user.lastLoginAt, lastLoginAt: new Date() },
          });
          await writeAudit(tx, {
            actorId: user.id,
            action: "LOGIN",
            entityType: "AdminUser",
            entityId: user.id,
            description: `ورود موفق مدیر «${user.username}»`,
            ipAddress: ip,
          });
        });

        return { id: user.id, name: user.username, email: user.email, username: user.username, tokenVersion: user.tokenVersion };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    jwt({ token, user }) {
      if (user) {
        token.uid = user.id;
        token.username = user.username;
        token.tokenVersion = user.tokenVersion ?? 0;
      }
      return token;
    },
    session({ session, token }) {
      session.user.id = String(token.uid ?? "");
      session.user.username = String(token.username ?? "");
      session.user.tokenVersion = Number(token.tokenVersion ?? 0);
      return session;
    },
  },
});
