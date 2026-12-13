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
  },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.userId = user.id as string;
        token.role = user.role;
        token.companyId = user.companyId;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = (token.userId as string) ?? "";
        session.user.role = token.role as Role;
        session.user.companyId = (token.companyId ?? null) as string | null;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
