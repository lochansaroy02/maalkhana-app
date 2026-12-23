import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { exchangePanelSecret } from "@/lib/adminPanelAccess";
import CreateDistrictAdmin from "./CreateDistrictAdmin";

export const dynamic = "force-dynamic";

export const metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" } as const;

export default async function Page() {
    const token = exchangePanelSecret((await headers()).get("x-admin-entry-code"));
    if (!token) notFound();
    return <CreateDistrictAdmin token={token} />;
}
