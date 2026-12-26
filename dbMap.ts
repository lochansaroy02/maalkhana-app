const databaseByHost: ReadonlyMap<string, string> = new Map([
    ["localhost", "DATABASE_URL"],
    ["127.0.0.1", "DATABASE_URL"],
    ["policetech.in", "POLICETECH_DATABASE_URL"],
    ["www.policetech.in", "POLICETECH_DATABASE_URL"],
    ["azamgarh.policetech.in", "AZAMGARH_DATABASE_URL"],
    ["www.azamgarh.policetech.in", "AZAMGARH_DATABASE_URL"],
    ["baghpath.policetech.in", "BAGHPATH_DATABASE_URL"],
    ["www.baghpath.policetech.in", "BAGHPATH_DATABASE_URL"],
    ["ballia.policetech.in", "BALLIA_DATABASE_URL"],
    ["www.ballia.policetech.in", "BALLIA_DATABASE_URL"],
    ["bhadoi.policetech.in", "BHADOI_DATABASE_URL"],
    ["www.bhadoi.policetech.in", "BHADOI_DATABASE_URL"],
    ["brailly.policetech.in", "BRAILLY_DATABASE_URL"],
    ["www.brailly.policetech.in", "BRAILLY_DATABASE_URL"],
    ["bulandshahr.policetech.in", "BULANDSHAHR_DATABASE_URL"],
    ["www.bulandshahr.policetech.in", "BULANDSHAHR_DATABASE_URL"],
    ["fatehpur.policetech.in", "FATEHPUR_DATABASE_URL"],
    ["www.fatehpur.policetech.in", "FATEHPUR_DATABASE_URL"],
    ["ghaziabad.policetech.in", "GHAZIABAD_DATABASE_URL"],
    ["www.ghaziabad.policetech.in", "GHAZIABAD_DATABASE_URL"],
    ["kushinagar.policetech.in", "KUSHINAGAR_DATABASE_URL"],
    ["www.kushinagar.policetech.in", "KUSHINAGAR_DATABASE_URL"],
    ["mau.policetech.in", "MAU_DATABASE_URL"],
    ["www.mau.policetech.in", "MAU_DATABASE_URL"],
    ["mirzapur.policetech.in", "MIRZAPUR_DATABASE_URL"],
    ["www.mirzapur.policetech.in", "MIRZAPUR_DATABASE_URL"],
    ["raebraili.policetech.in", "RAEBRAILI_DATABASE_URL"],
    ["www.raebraili.policetech.in", "RAEBRAILI_DATABASE_URL"],
    ["saharanpur.policetech.in", "SAHARANPUR_DATABASE_URL"],
    ["www.saharanpur.policetech.in", "SAHARANPUR_DATABASE_URL"],
    ["shamli.policetech.in", "SHAMLI_DATABASE_URL"],
    ["www.shamli.policetech.in", "SHAMLI_DATABASE_URL"],
]);

export function databaseEnvForHost(host: string | null): string | null {
    if (!host) return null;
    const hostname = host.toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
    const mapped = databaseByHost.get(hostname);
    if (mapped && (mapped !== "DATABASE_URL" || process.env.NODE_ENV === "development")) return mapped;

    // Keep existing single-database installs working until tenant URLs are configured.
    for (const envKey of databaseByHost.values()) {
        if (envKey !== "DATABASE_URL" && process.env[envKey] !== undefined) return null;
    }
    return "DATABASE_URL";
}

export function tenantAudience(host: string | null): string | undefined {
    const envKey = databaseEnvForHost(host);
    return envKey && envKey !== "DATABASE_URL" ? `maalkhana:${envKey}` : undefined;
}
