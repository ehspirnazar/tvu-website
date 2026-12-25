import "server-only";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { Types } from "mongoose";
import { connectDB } from "@/lib/db/mongoose";
import { AdminUser } from "@/models";
import { runAuditedWrite } from "@/lib/audit";
import { loginSchema } from "@/lib/validations/auth";
import { getClientIp } from "@/lib/utils/ip";
import { isDemoMode } from "@/lib/env";
import { authConfig } from "./config";
import { burnVerify, verifyPassword } from "./password";
import { clearAttempts, isLocked, recordFailure } from "./rate-limit";
import { LOGIN_LIMITS } from "./rate-limit-core";
import type { Role } from "./permissions";

class LockedError extends CredentialsSignin {
  code = "locked";
}

export function identifierKey(identifier: string): string {
  return `login:id:${identifier.trim().toLowerCase()}`;
}
export function ipKey(ip: string | null): string {
  return `login:ip:${ip ?? "unknown"}`;
}

type LoginUser = {
  _id: Types.ObjectId;
  username: string;
  email: string;
  passwordHash?: string;
  role: Role;
  isActive: boolean;
  tokenVersion: number;
  lastLoginAt: Date | null;
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { identifier: {}, password: {} },
      async authorize(credentials, request) {
        // در حالت demo ورود مدیر غیرفعال است و هیچ اتصال/خواندنی از پایگاه داده انجام نمی‌شود.
        if (isDemoMode()) return null;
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
        await connectDB();
        const user = await AdminUser.findOne({ $or: [{ username: normalized }, { email: normalized }] })
          .select("+passwordHash")
          .lean<LoginUser | null>();

        const valid = user?.passwordHash
          ? await verifyPassword(user.passwordHash, password)
          : (await burnVerify(password), false);

        if (!user || !valid || !user.isActive) {
          await recordFailure(idKey, LOGIN_LIMITS.identifier);
          await recordFailure(ipk, LOGIN_LIMITS.ip);
          return null;
        }

        await clearAttempts(idKey);
        const now = new Date();
        await runAuditedWrite({
          actorId: user._id,
          action: "LOGIN",
          entityType: "AdminUser",
          entityId: user._id,
          description: `ورود موفق مدیر «${user.username}»`,
          ipAddress: ip,
          mutate: async ({ auditId }) => {
            const updated = await AdminUser.findOneAndUpdate(
              { _id: user._id, isActive: true },
              {
                $set: { lastLoginAt: now, previousLoginAt: user.lastLoginAt ?? null, lastAuditId: auditId },
                $push: { appliedAuditIds: auditId },
              },
              { returnDocument: "after", runValidators: true },
            ).lean();
            return updated;
          },
        });

        return { id: user._id.toString(), name: user.username, email: user.email, username: user.username, tokenVersion: user.tokenVersion };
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
