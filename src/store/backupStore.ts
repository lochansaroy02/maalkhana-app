import axios from 'axios';
import { create } from 'zustand';

export interface BackupSummary {
    email: string;
    label: string;
    role: string;
    entries: number;
    vehicles: number;
}

export interface BackupResult {
    success: boolean;
    message?: string;
    data?: { filename: string; size: number };
}

type BackupStore = {
    getSummary: (userId: string, role: string) => Promise<BackupSummary | null>;
    downloadBackup: (userId: string, role: string, formats: ("bak" | "csv")[]) => Promise<BackupResult>;
};

// Errors come back as JSON, but with responseType "blob" axios hands us a Blob.
const errorMessage = async (err: any): Promise<string> => {
    const data = err?.response?.data;
    if (data instanceof Blob) {
        try {
            return JSON.parse(await data.text())?.message || "";
        } catch {
            return "";
        }
    }
    return data?.message || err?.message || "";
};

const filenameFrom = (disposition: string | undefined) =>
    disposition?.match(/filename="?([^";]+)"?/)?.[1] || `backup_${new Date().toISOString().slice(0, 10)}.zip`;

export const useBackupStore = create<BackupStore>(() => ({
    getSummary: async (userId, role) => {
        try {
            const res = await axios.get(`/api/backup?userId=${encodeURIComponent(userId)}&role=${encodeURIComponent(role)}`);
            return res.data?.data ?? null;
        } catch (err) {
            console.error("Backup summary failed:", err);
            return null;
        }
    },
    downloadBackup: async (userId, role, formats) => {
        try {
            const res = await axios.post(`/api/backup`, { userId, role, formats }, { responseType: "blob" });
            const blob: Blob = res.data;
            const filename = filenameFrom(res.headers["content-disposition"]);

            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 10_000);

            return { success: true, data: { filename, size: blob.size } };
        } catch (err) {
            console.error("Backup failed:", err);
            return { success: false, message: await errorMessage(err) };
        }
    },
}));
