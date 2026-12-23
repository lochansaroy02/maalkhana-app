"use client";

import { FormEvent, useState } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function CreateDistrictAdmin({ token }: { token: string }) {
    const t = useTranslations("ui.createAdmin");
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    async function create(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy) return;
        const form = event.currentTarget;
        const fields = new FormData(form);
        const password = fields.get("password");
        if (password !== fields.get("confirmation")) {
            setMessage(t("mismatch"));
            return;
        }
        setBusy(true);
        setMessage("");
        try {
            const response = await fetch("/api/district", {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ name: fields.get("name"), email: fields.get("email"), password }),
            });
            if (response.ok) {
                const { data } = await response.json();
                setMessage(t("created", { email: data.email }));
                form.reset();
            } else {
                const errors: Record<number, string> = { 404: "expired", 409: "duplicate", 400: "invalid" };
                setMessage(t(errors[response.status] ?? "failed"));
            }
        } catch {
            setMessage(t("failed"));
        } finally {
            setBusy(false);
        }
    }
    return (
        <main className="min-h-screen grid place-items-center p-4">
            <form onSubmit={create} className="grid w-full max-w-md gap-4 rounded-xl bg-white p-6 text-slate-900 shadow-lg">
                <h1 className="text-2xl font-semibold">{t("title")}</h1>
                <label>{t("district")}<Input name="name" required autoComplete="organization" /></label>
                <label>{t("email")}<Input name="email" type="text" required autoComplete="username" /></label>
                <label>{t("password")}<Input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
                <label>{t("confirm")}<Input name="confirmation" type="password" required minLength={8} autoComplete="new-password" /></label>
                <Button disabled={busy}>{busy ? t("saving") : t("submit")}</Button>
                <p role="status" className="text-sm empty:hidden">{message}</p>
            </form>
        </main>
    );
}
