import { hasPanelAccess } from "@/lib/adminPanelAccess";
import { Prisma } from "@/generated/prisma";
import { getPrisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";

// POST /api/district — Create new district
export const POST = async (req: NextRequest) => {
    if (!hasPanelAccess(req)) {
        return new NextResponse(null, { status: 404 });
    }
    const body = await req.json().catch(() => null);
    const { name, email, password } = body ?? {};
    if (typeof name !== "string" || !name.trim() || typeof email !== "string" ||
        !email.trim() ||
        typeof password !== "string" || !password.trim() || password.length < 8 || bcrypt.truncates(password)) {
        return NextResponse.json({ success: false, error: "Invalid account details" }, { status: 400 });
    }
    try {
        const prisma = getPrisma(req);
        const district = await prisma.district.create({
            data: { name: name.trim(), email: email.trim(), passwordHash: await bcrypt.hash(password, 10) },
            select: { id: true, name: true, email: true },
        });
        return NextResponse.json({ success: true, data: district }, { status: 201 });
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            return NextResponse.json({ success: false, error: "User ID already registered" }, { status: 409 });
        }
        return NextResponse.json({ success: false, error: "Failed to create district" }, { status: 500 });
    }
};

export const GET = async (req: Request) => {
    try {
        const prisma = getPrisma(req);
        const districts = await prisma.district.findMany({
            orderBy: { createdAt: "desc" },
            select: {
                id: true,
                name: true,
                email: true,
                createdAt: true,
            }, // exclude passwordHash
        });

        return NextResponse.json({ success: true, data: districts }, { status: 200 });
    } catch (error) {
        console.error("GET /api/district error:", error);
        return NextResponse.json(
            { success: false, error: "Failed to fetch districts" },
            { status: 500 }
        );
    }
};


