import { requireDistrict } from "@/lib/districtSession";
import { getPrisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
    const districtId = requireDistrict(request);
    if (typeof districtId !== "string") return districtId;
    const body = await request.json().catch(() => null);
    const { userId, email, newPassword } = body ?? {};
    const target = typeof userId === "string" && userId ? { id: userId } :
        typeof email === "string" && email ? { email } : null;
    if (!target || typeof newPassword !== "string" || !newPassword.trim() || newPassword.length < 6 || bcrypt.truncates(newPassword)) {
        return NextResponse.json({ success: false, error: "Select a user and enter a password of at least 6 characters and at most 72 bytes." }, { status: 400 });
    }
    try {
        const prisma = getPrisma(request);
        const result = await prisma.user.updateMany({
            where: { ...target, districtId },
            data: { passwordHash: await bcrypt.hash(newPassword, 10) },
        });
        if (!result.count) return NextResponse.json({ success: false, error: "User not found in this district." }, { status: 404 });
        return NextResponse.json({ success: true });
    } catch {
        return NextResponse.json({ success: false, error: "Could not update the password." }, { status: 500 });
    }
}
