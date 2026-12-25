import { BackupError, BackupFormat, backupSummary, buildBackupFiles, downloadResponse, packBackup, resolveBackupOwner } from "@/lib/backup/buildBackup";
import { getPrisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

const errorResponse = (error: unknown, fallback: string) => {
    if (error instanceof BackupError) {
        return NextResponse.json({ success: false, message: error.message }, { status: error.status });
    }
    console.error(fallback, error);
    return NextResponse.json({ success: false, message: fallback }, { status: 500 });
};

/** GET /api/backup?userId=&role= → account name and record counts for the modal. */
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const prisma = getPrisma(req);
        const owner = await resolveBackupOwner(prisma, searchParams.get("userId"), searchParams.get("role"));
        return NextResponse.json({ success: true, data: await backupSummary(prisma, owner) });
    } catch (error) {
        return errorResponse(error, "Failed to load backup details");
    }
}

/**
 * POST /api/backup  { userId, role, formats: ["bak", "csv"] }
 * Builds the backup and returns it as a download (a .zip when there are several files).
 */
export async function POST(req: NextRequest) {
    try {
        const body = await req.json().catch(() => ({}));
        const formats = (Array.isArray(body.formats) ? body.formats : ["bak", "csv"])
            .filter((f: unknown): f is BackupFormat => f === "bak" || f === "csv");
        if (formats.length === 0) throw new BackupError("Choose at least one file type");

        const prisma = getPrisma(req);
        const owner = await resolveBackupOwner(prisma, body.userId ?? null, body.role ?? null);
        const { files, base } = await buildBackupFiles(prisma, owner, formats);
        return downloadResponse(packBackup(files, base));
    } catch (error) {
        return errorResponse(error, "Failed to create backup");
    }
}
