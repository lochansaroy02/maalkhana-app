import { createHash, timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";

const panelLifetime = 15 * 60;
const audience = "district-admin-provisioning";

export function exchangePanelSecret(value: string | null) {
    const secret = process.env.ADMIN_PANEL_SECRET;
    if (!secret || !value) return null;
    const digest = (input: string) => createHash("sha256").update(input).digest();
    if (!timingSafeEqual(digest(value), digest(encodeURIComponent(secret)))) return null;
    return jwt.sign({}, secret, { algorithm: "HS256", audience, expiresIn: panelLifetime });
}

export function hasPanelAccess(request: Request) {
    const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
    if (!token || !process.env.ADMIN_PANEL_SECRET) return false;
    try {
        jwt.verify(token, process.env.ADMIN_PANEL_SECRET, { algorithms: ["HS256"], audience });
        return true;
    } catch {
        return false;
    }
}
