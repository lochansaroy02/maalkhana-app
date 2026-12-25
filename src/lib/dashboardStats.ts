import type { PrismaClient } from "@/generated/prisma";

/**
 * Dashboard numbers, shared by the police-station (/api/report?userId=…)
 * and admin (/api/report/get-all) endpoints so both return the same shape.
 * Pass a userId to scope to one police station, or nothing for all data.
 */
export const getDashboardBreakdown = async (prisma: PrismaClient, userId?: string) => {
    const scope = userId ? { userId } : {};

    const [totalCash, totalDesiWine, totalAngreziWine, totalWine, totalYellowItem] = await Promise.all([
        prisma.malkhanaEntry.aggregate({ _sum: { cash: true }, where: scope }),
        prisma.malkhanaEntry.aggregate({ _sum: { wine: true }, where: { wineType: "Desi", ...scope } }),
        prisma.malkhanaEntry.aggregate({ _sum: { wine: true }, where: { wineType: "Angrezi", ...scope } }),
        prisma.malkhanaEntry.aggregate({ _sum: { wine: true }, where: scope }),
        prisma.malkhanaEntry.aggregate({ _sum: { yellowItemPrice: true }, where: scope }),
    ]);

    const [
        malkhanaCount, malkhanaReleased, malkhanaMovement, malkhanaDestroy, malkhanaNilami, malkhanaReturned,
        vehicleCount, vehicleReleased, vehicleMovement, vehicleDestroy, vehicleNilami, vehicleReturned,
    ] = await Promise.all([
        prisma.malkhanaEntry.count({ where: scope }),
        prisma.malkhanaEntry.count({ where: { isRelease: true, ...scope } }),
        prisma.malkhanaEntry.count({ where: { isMovement: true, ...scope } }),
        prisma.malkhanaEntry.count({ where: { OR: [{ isDestroy: true }, { status: "destroy" }], ...scope } }),
        prisma.malkhanaEntry.count({ where: { isNilami: true, ...scope } }),
        prisma.malkhanaEntry.count({ where: { isReturned: true, ...scope } }),

        prisma.seizedVehicle.count({ where: scope }),
        prisma.seizedVehicle.count({ where: { isRelease: true, ...scope } }),
        prisma.seizedVehicle.count({ where: { isMovement: true, ...scope } }),
        prisma.seizedVehicle.count({ where: { isDestroy: true, ...scope } }),
        prisma.seizedVehicle.count({ where: { isNilami: true, ...scope } }),
        prisma.seizedVehicle.count({ where: { isReturned: true, ...scope } }),
    ]);

    return {
        // Totals (combined)
        totalEntries: malkhanaCount + vehicleCount,
        totalReturn: malkhanaReturned + vehicleReturned,
        totalMovement: malkhanaMovement + vehicleMovement,
        totalRelease: malkhanaReleased + vehicleReleased,

        malkhana: {
            total: malkhanaCount,
            release: malkhanaReleased,
            movement: malkhanaMovement,
            destroy: malkhanaDestroy,
            nilami: malkhanaNilami,
            returned: malkhanaReturned,
        },
        seizedVehicle: {
            total: vehicleCount,
            release: vehicleReleased,
            movement: vehicleMovement,
            destroy: vehicleDestroy,
            nilami: vehicleNilami,
            returned: vehicleReturned,
        },

        // Financials / items (Malkhana entries only)
        totalCash: totalCash._sum.cash || 0,
        totalYellowItems: totalYellowItem._sum.yellowItemPrice || 0,
        wine: {
            desi: totalDesiWine._sum.wine || 0,
            english: totalAngreziWine._sum.wine || 0,
            total: totalWine._sum.wine || 0,
        },
    };
};
