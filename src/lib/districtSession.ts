import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";

export function requireDistrict(request: Request) {
    const authorization = request.headers.get("authorization");
    const token = authorization?.match(/^Bearer (\S+)$/i)?.[1];
    try {
        if (token && process.env.JWT_TOKEN) {
            const claims = jwt.verify(token, process.env.JWT_TOKEN, { algorithms: ["HS256"] });
            if (typeof claims === "object" && typeof claims.id === "string") {
                if (claims.role === "district") return claims.id;
                return NextResponse.json({ success: false, error: "District administrator access required." }, { status: 403 });
            }
        }
    } catch {
        // Expired and invalid tokens both require a new sign-in.
    }
    return NextResponse.json({ success: false, error: "Please sign in again." }, { status: 401 });
}
