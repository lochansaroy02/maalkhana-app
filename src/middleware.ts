import { NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { databaseEnvForHost } from "../dbMap";

const localize = createMiddleware(routing);

export default function middleware(request: NextRequest) {
    const envKey = databaseEnvForHost(request.headers.get("host"));
    if (!envKey) {
        return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
    }
    if (envKey !== "DATABASE_URL" && !process.env[envKey]?.trim()) {
        return new NextResponse("Database unavailable for this hostname", {
            status: 503,
            headers: { "Cache-Control": "no-store" },
        });
    }
    if (/^\/api(?:\/|$)/.test(request.nextUrl.pathname)) {
        return NextResponse.next();
    }

    const pathname = request.nextUrl.pathname.replace(/\/$/, "");
    const secret = process.env.ADMIN_PANEL_SECRET;
    const match = pathname.match(/^\/(?:(en|hi)\/)?([^/]+)$/);
    if (secret && match && match[2] === encodeURIComponent(secret)) {
        const locale = match[1] ?? routing.defaultLocale;
        const url = new URL(`/${locale}/create-admin`, request.url);
        const headers = new Headers(request.headers);
        headers.set("x-admin-entry-code", encodeURIComponent(secret));
        const response = NextResponse.rewrite(url, { request: { headers } });
        response.headers.set("Cache-Control", "private, no-store");
        response.headers.set("Referrer-Policy", "no-referrer");
        return response;
    }
    if (/^\/(?:(en|hi)\/)?create-admin(?:\/|$)/.test(pathname)) {
        return new NextResponse(null, { status: 404 });
    }
    return localize(request);
}

export const config = {
    matcher: ["/api/:path*", "/((?!api/|trpc/|_next/|_vercel/|.*\\..*).*)"]
};
