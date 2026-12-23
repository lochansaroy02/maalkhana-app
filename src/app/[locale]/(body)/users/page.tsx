"use client";
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuthStore } from '@/store/authStore';
import { useUserStore } from '@/store/userStore';
import UserManagementDialog, { type UserAction } from './UserManagementDialog';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useFieldLabel } from '@/utils/useFieldLabel';
import AddUser from './AddUser';

const Page = () => {
    const { user } = useAuthStore()
    const t = useTranslations('ui.users');
    const tc = useTranslations('ui.common');
    const profile = useTranslations("ui.profile");
    const [action, setAction] = useState<UserAction | null>(null);
    const fl = useFieldLabel();
    const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
    const { getUsers, users, deleteUsers } = useUserStore()
    const [isModalOpen, setIsModalOpen] = useState<boolean>(false)


    useEffect(() => {
        if (user?.role === "district")
            getUsers();
    }, [user?.id, user?.role, getUsers]);

    const toggleSelection = (userId: string) => {
        setSelectedUserIds(prev =>
            prev.includes(userId)
                ? prev.filter(id => id !== userId)
                : [...prev, userId]
        );
    };
    const handleDeleteSelected = () => {
        if (selectedUserIds.length === 0) return alert(t("noneSelected"));
        const confirm = window.confirm(t("confirmDelete"));
        if (confirm) {
            deleteUsers(selectedUserIds);
            setSelectedUserIds([]);

        }
    };
    if (user?.role !== "district") return <p className="p-4">{profile("accessDenied")}</p>;
    return (
        <div className='glass-effect relative  min-h-screen p-4'>
            {action && <UserManagementDialog action={action} close={() => setAction(null)} />}
            {isModalOpen && <AddUser setIsModalOpen={setIsModalOpen} isModalOpen={isModalOpen} />}
            <div className='bg-maroon py-4 border border-gray-400 rounded-t-xl flex justify-center'>
                <h1 className='text-2xl uppercase text-[#fdf8e8] font-semibold'>{t('title')}</h1>
            </div>
            <div className='flex flex-wrap gap-2 justify-end px-4 items-center py-1    glass-noRound  rounded-b-xl'>
                <Button onClick={() => setIsModalOpen(true)} className='bg-blue cursor-pointer'>{t('addUser')}</Button>
                <Button onClick={() => setAction({ kind: "import" })}>{t("bulkAdd")}</Button>
                {selectedUserIds.length > 0 && <Button onClick={handleDeleteSelected} className='bg-red-800'>{t('deleteSelected')}</Button>}
            </div>
            <div className="overflow-x-auto mt-4 glass-effect shadow-md rounded-md">
                <table className="min-w-full divide-y  divide-blue-900/50 text-sm text-left">
                    <thead className="">
                        <tr>
                            <th className="px-6 py-3 font-semibold text-blue-100">{tc('select')}</th>
                            <th className="px-6 py-3 font-semibold text-blue-100">#</th>
                            <th className="px-6 py-3 font-semibold text-blue-100">{fl('name')}</th>
                            <th className="px-6 py-3 font-semibold text-blue-100">{fl('email')}</th>
                            <th className="px-6 py-3 font-semibold text-blue-100">{fl('mobileNo')}</th>
                            <th className="px-6 py-3 font-semibold text-blue-100">{fl('rank')}</th>
                            <th className="px-6 py-3 font-semibold text-blue-100">{fl('policeStation')}</th>
                            <th className="px-6 py-3 font-semibold text-blue-100">{fl('role')}</th>
                            <th className="px-6 py-3 font-semibold text-blue-100">{tc('actions')}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-blue-900/5 0">
                        {users?.map((user: any, index: number) => (
                            <tr key={user.id} className="hover:bg-blue/30 transition-all ease-in-out duration-300">
                                <td className="px-6 py-4 text-blue-100">
                                    <Checkbox
                                        checked={selectedUserIds.includes(user.id)}
                                        onCheckedChange={() => toggleSelection(user.id)}
                                    />
                                </td>
                                <td className="px-6 text-blue-100 py-4">{index + 1}</td>
                                <td className="px-6 text-blue-100 py-4">{user.name}</td>
                                <td className="px-6 text-blue-100 py-4">{user.email}</td>
                                <td className="px-6 text-blue-100 py-4">{user.mobileNo}</td>
                                <td className="px-6 text-blue-100 py-4">{user.rank}</td>
                                <td className="px-6 text-blue-100 py-4">{user.policeStation}</td>
                                <td className="px-6 text-blue-100 py-4">{user.role}</td>

                                <td className="px-6 py-4">
                                    <Button onClick={() => setAction({ kind: "password", id: user.id, email: user.email })}>
                                        {profile("changePassword")}
                                    </Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {users?.length === 0 && (
                    <div className="p-4 text-center text-gray-500">{tc('noData')}</div>
                )}
            </div>
        </div>
    );
};

export default Page;
