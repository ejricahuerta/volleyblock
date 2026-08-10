import { NextResponse, type NextRequest } from "next/server";
import {
  COOKIE_MAX_AGE,
  TEAM_ADMIN_COOKIE,
  TEAM_AUTH_COOKIE,
  getAccessCode,
} from "@/lib/auth-shared";

function isPublicPath(pathname: string): boolean {
  return (
    pathname === "/unauthorized" ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt"
  );
}

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  const codeParam = searchParams.get("code");
  const hasValidCode = codeParam !== null && codeParam === getAccessCode();
  const hasAuthCookie = request.cookies.get(TEAM_AUTH_COOKIE)?.value === "1";

  if (!hasAuthCookie && !hasValidCode) {
    const unauth = new URL("/unauthorized", request.url);
    const nameParam = searchParams.get("name");
    if (nameParam) {
      unauth.searchParams.set("name", nameParam);
    }
    return NextResponse.redirect(unauth);
  }

  const response = NextResponse.next();
  const secure = process.env.NODE_ENV === "production";

  if (hasValidCode) {
    response.cookies.set({
      name: TEAM_AUTH_COOKIE,
      value: "1",
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: COOKIE_MAX_AGE,
    });

    if (searchParams.get("admin") === "true") {
      response.cookies.set({
        name: TEAM_ADMIN_COOKIE,
        value: "1",
        httpOnly: true,
        secure,
        sameSite: "lax",
        path: "/",
        maxAge: COOKIE_MAX_AGE,
      });
    }

    // Strip code/admin after minting cookies; keep name for identity resolve
    if (codeParam !== null) {
      const clean = request.nextUrl.clone();
      clean.searchParams.delete("code");
      clean.searchParams.delete("admin");
      const redirect = NextResponse.redirect(clean);
      redirect.cookies.set({
        name: TEAM_AUTH_COOKIE,
        value: "1",
        httpOnly: true,
        secure,
        sameSite: "lax",
        path: "/",
        maxAge: COOKIE_MAX_AGE,
      });
      if (searchParams.get("admin") === "true") {
        redirect.cookies.set({
          name: TEAM_ADMIN_COOKIE,
          value: "1",
          httpOnly: true,
          secure,
          sameSite: "lax",
          path: "/",
          maxAge: COOKIE_MAX_AGE,
        });
      }
      return redirect;
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
