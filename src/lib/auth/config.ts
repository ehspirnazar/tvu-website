import type { NextAuthConfig } from "next-auth";

/** بخش سازگار با Edge/Proxy (بدون دسترسی به دیتابیس). */
export const authConfig = {
  pages: { signIn: "/admin/login" },
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  trustHost: true,
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const isLogin = pathname === "/admin/login";
      if (isLogin) return true;
      return !!auth?.user;
    },
  },
} satisfies NextAuthConfig;
