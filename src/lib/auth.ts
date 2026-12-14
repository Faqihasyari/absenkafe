import bcrypt from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { headers } from "next/headers";
import { authConfig } from "@/lib/auth.config";
import type { Role } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import {
  buildLoginRateLimitKey,
  getClientIpFromHeaders,
  loginRateLimiter,
} from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validations/auth";

class InactiveAccountError extends CredentialsSignin {
  code = "akun_nonaktif";
}

class RateLimitedError extends CredentialsSignin {
  code = "rate_limited";
}

async function resolveClientIp(request?: Request): Promise<string> {
  const fromReq = getClientIpFromHeaders(request?.headers);
  if (fromReq !== "unknown") return fromReq;

  try {
    const hdrs = await headers();
    return getClientIpFromHeaders(hdrs);
  } catch {
    return "unknown";
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.toLowerCase();
        const ip = await resolveClientIp(request);
        const rateLimitKey = buildLoginRateLimitKey(ip, email);

        if (loginRateLimiter.check(rateLimitKey).limited) {
          throw new RateLimitedError();
        }

        const user = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            name: true,
            email: true,
            passwordHash: true,
            role: true,
            companyId: true,
            isActive: true,
            sessionVersion: true,
          },
        });

        if (!user) {
          loginRateLimiter.recordFailure(rateLimitKey);
          return null;
        }

        const isValidPassword = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash
        );

        if (!isValidPassword) {
          loginRateLimiter.recordFailure(rateLimitKey);
          return null;
        }

        if (!user.isActive) {
          throw new InactiveAccountError();
        }

        loginRateLimiter.reset(rateLimitKey);

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role as Role,
          companyId: user.companyId,
          sessionVersion: user.sessionVersion,
        };
      },
    }),
  ],
});
