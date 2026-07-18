import type { NextAuthConfig } from "next-auth";

// Edge-safe config shared by middleware.ts (no Node-only imports here).
export const authConfig = {
  providers: [],
  trustHost: true, // required behind Vercel's proxy
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  callbacks: {
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const loggedIn = !!auth?.user;

      const isProtected =
        pathname.startsWith("/dashboard") ||
        pathname.startsWith("/intake") ||
        pathname.startsWith("/chat") ||
        pathname.startsWith("/routine") ||
        pathname.startsWith("/admin"); // role check happens in admin layout (needs DB)
      if (isProtected) return loggedIn;

      if (pathname === "/login" && loggedIn) {
        return Response.redirect(new URL("/dashboard", request.nextUrl));
      }
      return true;
    },
  },
} satisfies NextAuthConfig;
