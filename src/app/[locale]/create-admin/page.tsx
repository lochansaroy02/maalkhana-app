import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { exchangePanelSecret } from "@/lib/adminPanelAccess";
import CreateDistrictAdmin from "./CreateDistrictAdmin";

export const dynamic = "force-dynamic";

export const metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" } as const;

export default async function Page() {
    const requestHeaders = await headers();
    const token = exchangePanelSecret(requestHeaders.get("x-admin-entry-code"), requestHeaders.get("host"));
    if (!token) notFound();
    return <CreateDistrictAdmin token={token} />;
}
