"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuthStore } from "@/store/authStore";
import { useUserStore } from "@/store/userStore";
import { readUserWorkbook } from "@/utils/userImport";
import { useTranslations } from "next-intl";
import { FormEvent, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

export type UserAction = { kind: "import" } | { kind: "password"; id: string; email: string };

export default function UserManagementDialog({ action, close }: { action: UserAction; close: () => void }) {
    const t = useTranslations("ui.users");
    const profile = useTranslations("ui.profile");
    const cancel = useTranslations("ui.importModal");
    const dialog = useRef<HTMLDialogElement>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const { token, user } = useAuthStore();
    useEffect(() => { dialog.current?.showModal(); }, []);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (busy || !user) return;
        setError("");
        setBusy(true);
        const form = new FormData(event.currentTarget);
        try {
            let payload;
            if (action.kind === "import") {
                const file = form.get("workbook");
                if (!(file instanceof File)) return;
                payload = await readUserWorkbook(file);
            } else {
                const password = form.get("password");
                if (password !== form.get("confirm")) throw new Error(profile("mismatch"));
                payload = { userId: action.id, newPassword: password };
            }
            const url = action.kind === "import" ? "/api/user" : "/api/user/reset-password";
            const response = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify(payload),
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || t("requestFailed"));
            if (action.kind === "import") {
                await useUserStore.getState().getUsers();
                toast.success(t("imported", { count: result.count }));
            } else {
                toast.success(profile("updated"));
            }
            close();
        } catch (err) {
            setError(err instanceof Error ? err.message : t("requestFailed"));
        } finally {
            setBusy(false);
        }
    }

    return (
        <dialog ref={dialog} aria-labelledby="user-action-title" onCancel={event => {
            if (busy) event.preventDefault();
            else close();
        }} className="m-auto w-[min(92vw,30rem)] rounded-xl bg-white p-6 text-slate-900 shadow-xl backdrop:bg-black/60">
            <form onSubmit={submit} className="grid gap-4">
                <h2 id="user-action-title" className="text-xl font-semibold">{action.kind === "import" ? t("bulkAdd") : profile("changePassword")}</h2>
                {action.kind === "import" ? <>
                    <p className="text-sm">{t("importHelp")}</p>
                    <a className="w-fit text-blue-800 underline" href="/user-import-template.xlsx" download>{t("template")}</a>
                    <label>{t("workbook")}<Input type="file" name="workbook" accept=".xlsx" required /></label>
                </> : <>
                    <p>{action.email}</p>
                    <label>{profile("newPassword")}<Input type="password" name="password" autoComplete="new-password" minLength={6} required /></label>
                    <label>{profile("confirmPassword")}<Input type="password" name="confirm" autoComplete="new-password" minLength={6} required /></label>
                </>}
                {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
                <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" disabled={busy} onClick={close}>{cancel("cancel")}</Button>
                    <Button type="submit" disabled={busy}>{action.kind === "import" ? t(busy ? "importing" : "importUsers") : profile(busy ? "updating" : "update")}</Button>
                </div>
            </form>
        </dialog>
    );
}
