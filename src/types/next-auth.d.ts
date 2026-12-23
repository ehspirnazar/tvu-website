import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: { id: string; username: string; tokenVersion: number } & DefaultSession["user"];
  }
  interface User {
    username?: string;
    tokenVersion?: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    uid?: string;
    username?: string;
    tokenVersion?: number;
  }
}
