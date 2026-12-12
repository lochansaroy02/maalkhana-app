import { getDashboardBreakdown } from "@/lib/dashboardStats";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

// Admin dashboard: same numbers as /api/report, across all police stations.
export const GET = async () => {
    try {
        const [totalPoliceStation, breakdown] = await Promise.all([
            prisma.user.count(),
            getDashboardBreakdown(),
        ]);
        return NextResponse.json({
            success: true,
            breakdown: { totalPoliceStation, ...breakdown },
        });
    } catch (error) {
        console.error('Error fetching dashboard data:', error);
        return NextResponse.json(
            { success: false, message: 'Failed to fetch dashboard data' },
            { status: 500 },
        );
    }
};
