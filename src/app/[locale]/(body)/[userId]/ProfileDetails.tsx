"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/store/authStore";
import { useFieldLabel } from "@/utils/useFieldLabel";
import { useTranslations } from "next-intl";
import { FormEvent, useEffect, useState } from "react";

type Profile = { name: string; email: string; mobileNo?: string; rank?: string | null; policeStation?: string | null };
const userFields = ["name", "mobileNo", "rank", "policeStation"] as const;

export default function ProfileDetails({ token, district }: { token: string; district: boolean }) {
    const t = useTranslations("ui.profile");
    const common = useTranslations("ui.common");
    const fl = useFieldLabel();
    const [profile, setProfile] = useState<Profile | null>(null);
    const [draft, setDraft] = useState<Profile | null>(null);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<"loadError" | "saveError" | "saved" | null>(null);
    const [attempt, setAttempt] = useState(0);
    const fields = district ? (["name"] as const) : userFields;

    useEffect(() => {
        const controller = new AbortController();
        async function load() {
            try {
                const res = await fetch("/api/user/profile", {
                    headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: controller.signal,
                });
                if (!res.ok) throw new Error();
                const data: Profile = await res.json();
                if (!controller.signal.aborted) setProfile(data);
            } catch {
                if (!controller.signal.aborted) setMessage("loadError");
            }
        }
        setMessage(null);
        void load();
        return () => controller.abort();
    }, [token, attempt]);

    async function save(event: FormEvent) {
        event.preventDefault();
        if (!profile || !draft || saving) return;
        const changes = Object.fromEntries(fields
            .filter(key => (draft[key] ?? "").trim() !== (profile[key] ?? ""))
            .map(key => [key, draft[key]?.trim() ?? ""]));
        if (!Object.keys(changes).length) {
            setDraft(null);
            return;
        }
        setSaving(true);
        setMessage(null);
        try {
            const res = await fetch("/api/user/profile", {
                method: "PATCH",
                headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
                body: JSON.stringify(changes),
            });
            if (!res.ok) throw new Error();
            const updated: Profile = await res.json();
            setProfile(updated);
            useAuthStore.setState(state => state.token === token && state.user ? {
                user: { ...state.user, ...updated, rank: updated.rank ?? "", policeStation: updated.policeStation ?? "" },
            } : state);
            setDraft(null);
            setMessage("saved");
        } catch {
            setMessage("saveError");
        } finally {
            setSaving(false);
        }
    }

    return <section className="glass-effect grid gap-4 rounded-lg p-4 text-blue-100">
        {message && <p role={message === "saved" ? "status" : "alert"}>{t(message)}</p>}
        {profile ? <>
            <p><strong>{fl("email")}</strong> {profile.email}</p>
            {draft ? <form onSubmit={save} className="grid gap-3">
                {fields.map(key => <label key={key}>{fl(key)}
                    <Input type={key === "mobileNo" ? "tel" : "text"} required={key === "name"}
                        value={draft[key] ?? ""} disabled={saving}
                        onChange={event => setDraft({ ...draft, [key]: event.target.value })} />
                </label>)}
                <div className="flex flex-wrap gap-2">
                    <Button disabled={saving || !draft.name.trim()}>{t(saving ? "updating" : "saveDetails")}</Button>
                    <Button type="button" disabled={saving} onClick={() => { setDraft(null); setMessage(null); }}>{t("cancel")}</Button>
                </div>
            </form> : <>
                {fields.map(key => <p key={key}><strong>{fl(key)}</strong> {profile[key] || common("na")}</p>)}
                <Button className="w-fit" onClick={() => { setMessage(null); setDraft(profile); }}>{t("editDetails")}</Button>
            </>}
        </> : message === "loadError" ? <Button onClick={() => setAttempt(n => n + 1)}>{t("retry")}</Button> : <p>{common("loading")}</p>}
    </section>;
}
