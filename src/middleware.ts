import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Edge middleware: auth gate only (JWT check). "Has the user completed
// intake?" needs a DB read, so that check lives in the protected layouts.
export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/intake/:path*",
    "/chat/:path*",
    "/routine/:path*",
    "/admin/:path*",
    "/login",
  ],
};
