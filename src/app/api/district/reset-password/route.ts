import { hasPanelAccess } from "@/lib/adminPanelAccess";
import { getPrisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
    if (!hasPanelAccess(request)) {
        return new NextResponse(null, { status: 404 });
    }
    const { email, newPassword } = await request.json().catch(() => null) ?? {};
    if (typeof email !== "string" || !email.trim() || typeof newPassword !== "string" ||
        !newPassword.trim() || newPassword.length < 8 || bcrypt.truncates(newPassword)) {
        return NextResponse.json({ success: false, error: "Enter a user ID and a valid new password." }, { status: 400 });
    }
    try {
        const prisma = getPrisma(request);
        const { count } = await prisma.district.updateMany({
            where: { email: email.trim() },
            data: { passwordHash: await bcrypt.hash(newPassword, 10) },
        });
        if (!count) return NextResponse.json({ success: false, error: "District not found." }, { status: 404 });
        return NextResponse.json({ success: true });
    } catch {
        return NextResponse.json({ success: false, error: "Failed to reset password." }, { status: 500 });
    }
}
