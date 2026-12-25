import { BackupError, buildBackupFiles, downloadResponse, packBackup, resolveBackupOwner } from "@/lib/backup/buildBackup";
import { getPrisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

// Legacy endpoint kept for old clients; the app now uses /api/backup.
// Returns the full backup (.bak + .csv) as a .zip download.
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const prisma = getPrisma(req);
        const owner = await resolveBackupOwner(prisma, searchParams.get("userId"), searchParams.get("role") || "policeStation");
        const { files, base } = await buildBackupFiles(prisma, owner, ["bak", "csv"]);
        return downloadResponse(packBackup(files, base));
    } catch (error) {
        if (error instanceof BackupError) {
            return NextResponse.json({ success: false, message: error.message }, { status: error.status });
        }
        console.error("GET /api/all:", error);
        return NextResponse.json({ success: false, message: "Failed to create backup" }, { status: 500 });
    }
}
