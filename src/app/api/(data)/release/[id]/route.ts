
import { getPrisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

// neeed to select data 

export async function GET(request: NextRequest, { params }: { params: any }) {
    const prisma = getPrisma(request);
    const { id } = await params;
    const entry = await prisma.malkhanaEntry.findUnique({
        where: { id }
    });
    return NextResponse.json(entry);
}
