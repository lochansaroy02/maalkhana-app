import { requireDistrict } from "@/lib/districtSession";
import { getPrisma } from "@/lib/prisma";
import { Prisma } from "@/generated/prisma";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";

function failure(error: string, status = 400) {
    return NextResponse.json({ success: false, error }, { status });
}

export async function POST(request: NextRequest) {
    const districtId = requireDistrict(request);
    if (typeof districtId !== "string") return districtId;
    const body = await request.json().catch(() => null);
    const bulk = Array.isArray(body);
    const entries = bulk ? body : [body];
    if (!entries.length || entries.length > 100) return failure("Upload between 1 and 100 users at a time.");

    const emails = new Map<string, string>();
    const users = [];
    for (const [index, entry] of entries.entries()) {
        const row = bulk ? `Row ${Number.isSafeInteger(entry?.row) ? entry.row : index + 2}: ` : "";
        if (!entry || typeof entry !== "object") return failure(row + "Invalid user.");
        const { name, email, password, role, mobileNo = "", rank = "", policeStation = "" } = entry;
        if (typeof name !== "string" || !name.trim()) return failure(row + "Enter a name.");
        if (typeof email !== "string" || !email.trim()) return failure(row + "Enter a user ID.");
        if (typeof password !== "string" || !password.trim() || (bulk && password.length < 6) || bcrypt.truncates(password)) {
            return failure(row + "Enter a valid password (at least 6 characters for imports, at most 72 bytes).");
        }
        if (!["user", "admin"].includes(role)) return failure(row + "Choose admin or user for Role.");
        if (![mobileNo, rank, policeStation].every(value => typeof value === "string")) return failure(row + "Invalid contact or station details.");
        const key = email.trim().toLowerCase();
        if (emails.has(key)) return failure(row + "This user ID appears twice in the upload.");
        emails.set(key, row);
        users.push({ name: name.trim(), email: email.trim(), password, role, districtId, mobileNo, rank, policeStation });
    }

    try {
        const prisma = getPrisma(request);
        const existing = await prisma.user.findFirst({
            where: { email: { in: [...emails.keys()], mode: "insensitive" } },
            select: { email: true },
        });
        if (existing) return failure(emails.get(existing.email.toLowerCase()) + "This user ID is already registered.", 409);
        const data = await Promise.all(users.map(async ({ password, ...user }) => ({
            ...user, passwordHash: await bcrypt.hash(password, 10),
        })));
        if (bulk) {
            const { count } = await prisma.user.createMany({ data });
            return NextResponse.json({ success: true, count }, { status: 201 });
        }
        const user = await prisma.user.create({ data: data[0], omit: { passwordHash: true } });
        return NextResponse.json({ success: true, data: user }, { status: 201 });
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            return failure("A user ID is already registered.", 409);
        }
        return failure("Could not create the users.", 500);
    }
}

export const GET = async (req: NextRequest) => {

    const districtId = requireDistrict(req);
    if (typeof districtId !== "string") return districtId;
    try {
        const prisma = getPrisma(req);
        const users = await prisma.user.findMany({
            orderBy: { createdAt: "desc" },
            where: { districtId },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                mobileNo: true,
                rank: true,
                policeStation: true,
                createdAt: true,
            },
        });

        return NextResponse.json({ success: true, data: users }, { status: 200 });
    } catch (error) {
        console.error("GET /api/user error:", error);
        return NextResponse.json(
            { success: false, error: "Failed to fetch users" },
            { status: 500 }
        );
    }
};
