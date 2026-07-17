import NextAuth from "next-auth";
import type { Provider } from "next-auth/providers";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { authConfig } from "@/auth.config";

// Node-only auth entrypoint (used by route handlers / server components).
// middleware.ts uses the edge-safe authConfig without providers.

const providers: Provider[] = [
  Credentials({
    id: "otp",
    name: "Phone OTP",
    credentials: {
      phone: { label: "Phone", type: "tel" },
      code: { label: "OTP", type: "text" },
    },
    async authorize(credentials) {
      const phone = typeof credentials?.phone === "string" ? credentials.phone : "";
      const code = typeof credentials?.code === "string" ? credentials.code : "";

      // Dynamic imports keep ioredis/prisma out of any edge bundle.
      const [{ normalizeIndianPhone }, { verifyOtp }, { db }] =
        await Promise.all([
          import("@/lib/phone"),
          import("@/lib/otp"),
          import("@/lib/db"),
        ]);

      const normalized = normalizeIndianPhone(phone);
      if (!normalized || !/^\d{6}$/.test(code)) return null;

      const valid = await verifyOtp(normalized, code);
      if (!valid) return null;

      const user = await db.user.upsert({
        where: { phone: normalized },
        create: { phone: normalized },
        update: { deletedAt: null }, // returning user un-soft-deletes
      });
      return { id: user.id, name: user.name };
    },
  }),
];

// Google fallback only when configured
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    })
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers,
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user, account }) {
      if (user?.id) token.uid = user.id;
      // Google sign-in: ensure a User row exists, keyed by email
      if (account?.provider === "google" && token.email) {
        const { db } = await import("@/lib/db");
        const dbUser = await db.user.upsert({
          where: { email: token.email },
          create: { email: token.email, name: token.name ?? null },
          update: { deletedAt: null },
        });
        token.uid = dbUser.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.uid) session.user.id = token.uid as string;
      return session;
    },
  },
});
