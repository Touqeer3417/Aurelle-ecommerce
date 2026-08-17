import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

/**
 * Route protection at the edge. This is the first line of defense —
 * every admin server action re-verifies authorization independently.
 */
export default auth((req) => {
  const { nextUrl } = req;
  const user = req.auth?.user;

  if (nextUrl.pathname.startsWith("/admin")) {
    if (!user) {
      const login = new URL("/login", nextUrl);
      login.searchParams.set("callbackUrl", nextUrl.pathname);
      return NextResponse.redirect(login);
    }
    if (user.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/", nextUrl));
    }
  }

  if (nextUrl.pathname.startsWith("/orders") && !user) {
    const login = new URL("/login", nextUrl);
    login.searchParams.set("callbackUrl", nextUrl.pathname);
    return NextResponse.redirect(login);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/admin/:path*", "/orders/:path*"],
};
