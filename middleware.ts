import { NextResponse, type NextRequest } from "next/server";

const TEAM_AUTH_COOKIE = "team_auth";
const TEAM_ADMIN_COOKIE = "team_admin";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 90;

function accessCode(): string {
  return process.env.TEAM_ACCESS_CODE?.trim() || "1inch";
}

function isPublicPath(pathname: string): boolean {
  return (
    pathname === "/unauthorized" ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt"
  );
}

export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  const codeParam = searchParams.get("code");
  const hasValidCode = codeParam !== null && codeParam === accessCode();
  const hasAuthCookie = request.cookies.get(TEAM_AUTH_COOKIE)?.value === "1";

  if (!hasAuthCookie && !hasValidCode) {
    return NextResponse.redirect(new URL("/unauthorized", request.url));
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

    // Strip auth query params after minting cookies
    if (codeParam !== null) {
      const clean = request.nextUrl.clone();
      clean.searchParams.delete("code");
      clean.searchParams.delete("admin");
      const redirect = NextResponse.redirect(clean);
      response.cookies.getAll().forEach((cookie) => {
        redirect.cookies.set(cookie);
      });
      // Re-apply cookies explicitly for redirect response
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
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
