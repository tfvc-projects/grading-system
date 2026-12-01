import ButtonComponent from '@/components/button-component';
import ModalComponent from '@/components/modal-component';
import TableComponent, { type TableColumn } from '@/components/table-component';
import AppLayout from '@/layouts/app-layout';
import api from '@/lib/api';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import { Ban, CheckCircle, Pencil, Plus, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Role Maintenance', href: '/roles' }];

type Permission = {
    id: number;
    name: string;
    slug: string;
    module: string;
    is_active: boolean;
};

type Role = {
    id: number;
    name: string;
    description: string | null;
    is_active: boolean;
    permissions: Permission[];
};

type RoleForm = {
    name: string;
    description: string;
    is_active: boolean;
    permission_ids: number[];
};

type FeedbackType = 'success' | 'error';

const initialForm: RoleForm = {
    name: '',
    description: '',
    is_active: true,
    permission_ids: [],
};

export default function RoleMaintenance() {
    const [roles, setRoles] = useState<Role[]>([]);
    const [permissions, setPermissions] = useState<Permission[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState<RoleForm>(initialForm);
    const [saving, setSaving] = useState(false);
    const [updatingStatus, setUpdatingStatus] = useState(false);

    const [confirmModal, setConfirmModal] = useState<{
        show: boolean;
        role: Role | null;
    }>({
        show: false,
        role: null,
    });

    const editingRole = roles.find((role) => role.id === editingId);
    const isSuperAdmin = editingRole?.name === 'super_admin';

    const showFeedback = (type: FeedbackType, message: string) => {
        window.dispatchEvent(
            new CustomEvent('app:feedback', {
                detail: { type, message },
            }),
        );
    };

    const getErrorMessage = (error: unknown, fallback: string) => {
        if (typeof error === 'object' && error !== null && 'response' in error) {
            const response = error.response;

            if (typeof response === 'object' && response !== null && 'data' in response) {
                const data = response.data;

                if (typeof data === 'object' && data !== null) {
                    if ('errors' in data && typeof data.errors === 'object' && data.errors !== null) {
                        const firstError = Object.values(data.errors).flat()[0];
                        if (typeof firstError === 'string') return firstError;
                    }

                    if ('message' in data && typeof data.message === 'string') {
                        return data.message;
                    }
                }
            }
        }

        return fallback;
    };

    const fetchData = async () => {
        try {
            setLoading(true);

            const [rolesResponse, permissionsResponse] = await Promise.all([api.get('/roles'), api.get('/permissions')]);

            setRoles(rolesResponse.data.data);
            setPermissions(permissionsResponse.data.data);
        } catch {
            showFeedback('error', 'Unable to load roles and permissions.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const getModulePermissions = (module: string) => permissions.filter((permission) => permission.module === module && permission.is_active);

    const getViewPermission = (module: string) => getModulePermissions(module).find((permission) => permission.slug.endsWith('.view'));

    const normalizePermissions = (permissionIds: number[]) => {
        return permissionIds.filter((id) => {
            const permission = permissions.find((item) => item.id === id);
            if (!permission) return false;

            const viewPermission = getViewPermission(permission.module);

            return permission.slug.endsWith('.view') || (viewPermission && permissionIds.includes(viewPermission.id));
        });
    };

    const openCreateModal = () => {
        setEditingId(null);
        setForm(initialForm);
        setShowModal(true);
    };

    const openEditModal = (role: Role) => {
        if (role.name === 'super_admin') return;

        setEditingId(role.id);

        setForm({
            name: role.name,
            description: role.description ?? '',
            is_active: role.is_active,
            permission_ids: normalizePermissions(role.permissions.map((permission) => permission.id)),
        });

        setShowModal(true);
    };

    const closeFormModal = () => {
        if (saving) return;

        setShowModal(false);
        setEditingId(null);
        setForm(initialForm);
    };

    const handleSave = async () => {
        if (isSuperAdmin || saving) return;

        try {
            setSaving(true);

            const { permission_ids, ...roleData } = form;
            let roleId = editingId;

            if (editingId) {
                await api.put(`/roles/${editingId}`, roleData);
            } else {
                const response = await api.post('/roles', roleData);
                roleId = response.data.data.id;
            }

            await api.put(`/roles/${roleId}/permissions`, { permission_ids });

            setShowModal(false);
            setForm(initialForm);
            setEditingId(null);

            await fetchData();

            showFeedback('success', editingId ? 'Role updated successfully.' : 'Role created successfully.');
        } catch (error) {
            showFeedback('error', getErrorMessage(error, 'Unable to save role.'));
        } finally {
            setSaving(false);
        }
    };

    const openStatusConfirmation = (role: Role) => {
        if (role.name === 'super_admin') return;

        setConfirmModal({ show: true, role });
    };

    const handleCancelConfirmation = () => {
        if (updatingStatus) return;
        setConfirmModal({ show: false, role: null });
    };

    const handleToggleStatus = async () => {
        const role = confirmModal.role;
        if (!role || role.name === 'super_admin') return;

        const newStatus = !role.is_active;

        try {
            setUpdatingStatus(true);

            await api.patch(`/roles/${role.id}`, {
                is_active: newStatus,
            });

            setConfirmModal({ show: false, role: null });

            await fetchData();

            showFeedback('success', `Role ${newStatus ? 'activated' : 'deactivated'} successfully.`);
        } catch (error) {
            showFeedback('error', getErrorMessage(error, 'Unable to update role status.'));
        } finally {
            setUpdatingStatus(false);
        }
    };

    const togglePermission = (permissionId: number) => {
        const selectedPermission = permissions.find((permission) => permission.id === permissionId);
        if (!selectedPermission) return;

        const modulePermissions = getModulePermissions(selectedPermission.module);
        const viewPermission = getViewPermission(selectedPermission.module);
        if (!viewPermission) return;

        setForm((current) => {
            const selected = current.permission_ids.includes(permissionId);

            if (selectedPermission.id === viewPermission.id) {
                return {
                    ...current,
                    permission_ids: selected
                        ? current.permission_ids.filter((id) => !modulePermissions.some((permission) => permission.id === id))
                        : [...current.permission_ids, permissionId],
                };
            }

            if (!current.permission_ids.includes(viewPermission.id)) return current;

            return {
                ...current,
                permission_ids: selected ? current.permission_ids.filter((id) => id !== permissionId) : [...current.permission_ids, permissionId],
            };
        });
    };

    const toggleModulePermissions = (module: string) => {
        const modulePermissions = getModulePermissions(module);
        const viewPermission = getViewPermission(module);
        if (!viewPermission) return;

        const moduleIds = modulePermissions.map((permission) => permission.id);
        const allSelected = moduleIds.every((id) => form.permission_ids.includes(id));

        setForm((current) => ({
            ...current,
            permission_ids: allSelected
                ? current.permission_ids.filter((id) => !moduleIds.includes(id))
                : [...new Set([...current.permission_ids, ...moduleIds])],
        }));
    };

    const groupedPermissions = permissions
        .filter((permission) => permission.is_active)
        .reduce<Record<string, Permission[]>>((groups, permission) => {
            groups[permission.module] ??= [];
            groups[permission.module].push(permission);
            return groups;
        }, {});

    const columns: TableColumn<Role>[] = [
        {
            key: 'actions',
            label: 'Actions',
            headerClassName: 'w-[140px] min-w-[140px] whitespace-nowrap text-center px-4',
            className: 'w-[140px] min-w-[140px] whitespace-nowrap text-center px-4',
            render: (role) =>
                role.name === 'super_admin' ? (
                    <div className="flex justify-center">
                        <span className="group relative">
                            <ShieldCheck className="text-muted-foreground size-7 cursor-pointer rounded-md p-0.5" />
                            <span className="pointer-events-none absolute bottom-full left-1/2 z-[100] mb-2 min-w-max -translate-x-1/2 rounded-lg bg-gray-900 px-3 py-2 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition group-hover:opacity-100">
                                Protected Account
                                <span className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-gray-900" />
                            </span>
                        </span>
                    </div>
                ) : (
                    <div className="flex items-center justify-center gap-3">
                        <span className="group relative">
                            <ButtonComponent
                                icon={Pencil}
                                buttonType="text"
                                customClass="size-8 rounded-md p-0 text-blue-600 hover:bg-blue-50"
                                aria-label="Edit"
                                onClick={() => openEditModal(role)}
                            />
                            <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 rounded-lg bg-gray-900 px-3 py-2 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition group-hover:opacity-100">
                                Edit
                                <span className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-gray-900" />
                            </span>
                        </span>

                        <span className="group relative">
                            <ButtonComponent
                                icon={role.is_active ? Ban : CheckCircle}
                                buttonType="text"
                                customClass={`size-8 rounded-md p-0 ${
                                    role.is_active ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'
                                }`}
                                aria-label={role.is_active ? 'Deactivate' : 'Activate'}
                                onClick={() => openStatusConfirmation(role)}
                            />
                            <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 rounded-lg bg-gray-900 px-3 py-2 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition group-hover:opacity-100">
                                {role.is_active ? 'Deactivate' : 'Activate'}
                                <span className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-gray-900" />
                            </span>
                        </span>
                    </div>
                ),
        },
        {
            key: 'name',
            label: 'Role',
            render: (role) => <span className="font-medium">{role.name}</span>,
        },
        {
            key: 'description',
            label: 'Description',
            render: (role) => role.description || '-',
        },
        {
            key: 'permissions',
            label: 'Permissions',
            render: (role) =>
                role.name === 'super_admin' ? permissions.filter((permission) => permission.is_active).length : role.permissions.length,
        },
        {
            key: 'status',
            label: 'Status',
            render: (role) => (
                <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                        role.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}
                >
                    {role.is_active ? 'Active' : 'Inactive'}
                </span>
            ),
        },
    ];

    const statusModal = {
        show: confirmModal.show,
        title: `${confirmModal.role?.is_active ? 'Deactivate' : 'Activate'} Role?`,
        message: `Are you sure you want to ${confirmModal.role?.is_active ? 'deactivate' : 'activate'} "${confirmModal.role?.name}"?`,
        confirmText: confirmModal.role?.is_active ? 'Deactivate' : 'Activate',
        confirmType: (confirmModal.role?.is_active ? 'danger' : 'success') as 'danger' | 'success',
        loading: updatingStatus,
        onConfirm: handleToggleStatus,
        onCancel: handleCancelConfirmation,
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Role Maintenance" />

            <div className="flex h-full flex-1 flex-col gap-4 rounded-xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold">Role Maintenance</h1>
                        <p className="text-muted-foreground mt-1 text-sm">Manage system roles and their permissions.</p>
                    </div>

                    <ButtonComponent text="Add Role" icon={Plus} buttonType="primary" onClick={openCreateModal} />
                </div>

                <TableComponent columns={columns} data={roles} getRowKey={(role) => role.id} loading={loading} emptyMessage="No roles found." />

                {showModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
                        <div className="bg-background my-8 w-full max-w-2xl space-y-5 rounded-xl p-6 shadow-xl">
                            <h2 className="text-xl font-semibold">{editingId ? 'Edit Role' : 'Add Role'}</h2>

                            <div className="space-y-3">
                                <input
                                    value={form.name}
                                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                                    placeholder="Role Name (e.g. teacher)"
                                    className="w-full rounded-lg border px-3 py-2"
                                />

                                <textarea
                                    value={form.description}
                                    onChange={(event) => setForm({ ...form, description: event.target.value })}
                                    placeholder="Role Description"
                                    className="w-full rounded-lg border px-3 py-2"
                                />

                                <label className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={form.is_active}
                                        onChange={(event) =>
                                            setForm({
                                                ...form,
                                                is_active: event.target.checked,
                                            })
                                        }
                                    />
                                    Active
                                </label>
                            </div>

                            <div>
                                <h3 className="mb-3 font-semibold">Assign Permissions</h3>

                                <div className="max-h-72 space-y-4 overflow-y-auto rounded-lg border p-4">
                                    {isSuperAdmin && (
                                        <p className="text-sm text-green-600">Super Admin has full system access. Permissions cannot be modified.</p>
                                    )}

                                    {Object.entries(groupedPermissions).length === 0 ? (
                                        <p className="text-muted-foreground text-sm">No active permissions available.</p>
                                    ) : (
                                        Object.entries(groupedPermissions).map(([module, modulePermissions]) => (
                                            <div key={module}>
                                                <div className="mb-3 flex items-center justify-between">
                                                    <h4 className="font-medium">{module}</h4>

                                                    <label className="flex items-center gap-2 text-sm font-medium">
                                                        <input
                                                            type="checkbox"
                                                            checked={modulePermissions.every((permission) =>
                                                                form.permission_ids.includes(permission.id),
                                                            )}
                                                            disabled={isSuperAdmin || !getViewPermission(module)}
                                                            onChange={() => toggleModulePermissions(module)}
                                                        />
                                                        Check All
                                                    </label>
                                                </div>

                                                <div className="grid gap-2 sm:grid-cols-2">
                                                    {modulePermissions.map((permission) => {
                                                        const viewPermission = getViewPermission(module);
                                                        const isView = permission.id === viewPermission?.id;
                                                        const hasView = viewPermission ? form.permission_ids.includes(viewPermission.id) : false;

                                                        return (
                                                            <label key={permission.id} className="flex items-center gap-2 text-sm">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={isSuperAdmin || form.permission_ids.includes(permission.id)}
                                                                    disabled={isSuperAdmin || (!isView && !hasView)}
                                                                    onChange={() => togglePermission(permission.id)}
                                                                />
                                                                {permission.name}
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>

                            <div className="flex justify-end gap-2">
                                <ButtonComponent text="Cancel" buttonType="danger" disabled={saving} onClick={closeFormModal} />

                                {!isSuperAdmin && (
                                    <ButtonComponent text="Save" buttonType="success" loading={saving} loadingText="Saving..." onClick={handleSave} />
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <ModalComponent {...statusModal} />
        </AppLayout>
    );
}
