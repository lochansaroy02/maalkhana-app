import { Prisma } from "@/generated/prisma";
import { requireSession } from "@/lib/districtSession";
import { getPrisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

const districtFields = { name: true, email: true } as const;
const userFields = { ...districtFields, mobileNo: true, rank: true, policeStation: true } as const;

function failure(status: number) {
    return NextResponse.json({ success: false }, { status });
}

export async function GET(request: Request) {
    const session = requireSession(request);
    if (session instanceof Response) return session;
    const where = { id: session.id };
    try {
        const prisma = getPrisma(request);
        const profile = session.role === "district"
            ? await prisma.district.findUnique({ where, select: districtFields })
            : await prisma.user.findUnique({ where, select: userFields });
        return profile ? NextResponse.json(profile) : failure(404);
    } catch {
        return failure(500);
    }
}

export async function PATCH(request: Request) {
    const session = requireSession(request);
    if (session instanceof Response) return session;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) return failure(400);
    const allowed = session.role === "district" ? ["name"] : ["name", "mobileNo", "rank", "policeStation"];
    const data: Partial<Record<"name" | "mobileNo" | "rank" | "policeStation", string>> = {};
    for (const [key, value] of Object.entries(body)) {
        if (!allowed.includes(key) || typeof value !== "string") return failure(400);
        if (key === "name" && !value.trim()) return failure(400);
        data[key as keyof typeof data] = value.trim();
    }
    if (!Object.keys(data).length) return failure(400);
    const where = { id: session.id };
    try {
        const prisma = getPrisma(request);
        const profile = session.role === "district"
            ? await prisma.district.update({ where, data: { name: data.name }, select: districtFields })
            : await prisma.user.update({ where, data, select: userFields });
        return NextResponse.json(profile);
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return failure(404);
        return failure(500);
    }
}
