import { createHash, timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";
import { tenantAudience } from "../../dbMap";

const panelLifetime = 15 * 60;
function panelAudience(host: string | null) {
    const tenant = tenantAudience(host);
    return tenant ? `district-admin-provisioning:${tenant}` : "district-admin-provisioning";
}

export function exchangePanelSecret(value: string | null, host: string | null) {
    const secret = process.env.ADMIN_PANEL_SECRET;
    if (!secret || !value) return null;
    const digest = (input: string) => createHash("sha256").update(input).digest();
    if (!timingSafeEqual(digest(value), digest(encodeURIComponent(secret)))) return null;
    return jwt.sign({}, secret, { algorithm: "HS256", audience: panelAudience(host), expiresIn: panelLifetime });
}

export function hasPanelAccess(request: Request) {
    const token = request.headers.get("authorization")?.match(/^Bearer (\S+)$/)?.[1];
    if (!token || !process.env.ADMIN_PANEL_SECRET) return false;
    try {
        jwt.verify(token, process.env.ADMIN_PANEL_SECRET, {
            algorithms: ["HS256"],
            audience: panelAudience(request.headers.get("host")),
        });
        return true;
    } catch {
        return false;
    }
}
