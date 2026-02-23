import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
    const { nextUrl } = req;
    const isLoggedIn = !!req.auth;
    const isAuthPage = nextUrl.pathname === "/login";
    const isApiSync = nextUrl.pathname.startsWith("/api/v1/sync");

    // API sync routes: no session needed (uses API Key auth)
    if (isApiSync) return NextResponse.next();

    // If not logged in and not on auth page → redirect to login
    if (!isLoggedIn && !isAuthPage) {
        return NextResponse.redirect(new URL("/login", nextUrl));
    }

    // If logged in and on auth page → redirect to dashboard
    if (isLoggedIn && isAuthPage) {
        return NextResponse.redirect(new URL("/dashboard", nextUrl));
    }

    return NextResponse.next();
});

export const config = {
    matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico).*)"],
};
