import type { NextAuthConfig } from "next-auth";
import type { Role } from "@/lib/constants";

/**
 * Konfigurasi Auth.js v5 yang aman untuk runtime ringan (proxy.ts)
 * tanpa mengimpor Prisma atau bcryptjs.
 */
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 hari
  },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.userId = user.id as string;
        token.role = user.role;
        token.companyId = user.companyId;
        token.sessionVersion = user.sessionVersion;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = (token.userId as string) ?? "";
        session.user.role = token.role as Role;
        session.user.companyId = (token.companyId ?? null) as string | null;
        session.user.sessionVersion =
          typeof token.sessionVersion === "number" ? token.sessionVersion : 0;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
