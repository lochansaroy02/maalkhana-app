import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";

export function requireSession(request: Request) {
    const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
    try {
        if (token && process.env.JWT_TOKEN) {
            const claims = jwt.verify(token, process.env.JWT_TOKEN, { algorithms: ["HS256"] });
            if (typeof claims === "object" && typeof claims.id === "string" && claims.id &&
                ["district", "policeStation", "asp"].includes(claims.role)) {
                return { id: claims.id, role: claims.role as "district" | "policeStation" | "asp" };
            }
        }
    } catch {
        // Expired and invalid tokens both require a new sign-in.
    }
    return NextResponse.json({ success: false, error: "Please sign in again." }, { status: 401 });
}

export function requireDistrict(request: Request) {
    const session = requireSession(request);
    if (session instanceof Response) return session;
    if (session.role === "district") return session.id;
    return NextResponse.json({ success: false, error: "District administrator access required." }, { status: 403 });
}
