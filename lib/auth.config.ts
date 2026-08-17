import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe auth configuration shared by middleware and the full auth setup.
 * Must not import Prisma, bcrypt or any Node-only module.
 */
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: { strategy: "jwt" },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    session({ session, token }) {
      if (token.id) session.user.id = token.id;
      if (token.role) session.user.role = token.role;
      return session;
    },
  },
  providers: [], // providers are attached in lib/auth.ts (Node runtime only)
} satisfies NextAuthConfig;
