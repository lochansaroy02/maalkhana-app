
import { getPrisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest, { params }: { params: any }) {
    const prisma = getPrisma(request);
    const { id } = await params;
    const entry = await prisma.seizedVehicle.findUnique({
        where: { id }
    });
    return NextResponse.json({
        success: true,
        data: entry
    });
}
