import { PrismaClient } from "@/generated/prisma";
import { databaseEnvForHost } from "../../dbMap";

const globalForPrisma = globalThis as typeof globalThis & {
    prismaByDatabase?: Map<string, PrismaClient>;
};
const clients = globalForPrisma.prismaByDatabase ??= new Map<string, PrismaClient>();

export function getPrisma(request: Request): PrismaClient {
    const envKey = databaseEnvForHost(request.headers.get("host"));
    const datasourceUrl = envKey ? process.env[envKey]?.trim() : undefined;
    if (!envKey || !datasourceUrl) {
        throw new Error("No database configured for this hostname");
    }

    let client = clients.get(envKey);
    if (!client) {
        client = new PrismaClient({ datasourceUrl, log: ["error"] });
        clients.set(envKey, client);
    }
    return client;
}
