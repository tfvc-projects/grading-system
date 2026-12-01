import { useCallback, useEffect, useState } from 'react';
import { RoleStore, type Permission, type Role } from './store';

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

export const useRoles = () => {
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

    const getErrorMessage = (error: unknown, fallback: string): string => {
        if (typeof error === 'object' && error !== null && 'response' in error) {
            const response = error.response;

            if (typeof response === 'object' && response !== null && 'data' in response) {
                const data = response.data;

                if (typeof data === 'object' && data !== null) {
                    if ('errors' in data && typeof data.errors === 'object' && data.errors !== null) {
                        const firstError = Object.values(data.errors).flat()[0];

                        if (typeof firstError === 'string') {
                            return firstError;
                        }
                    }

                    if ('message' in data && typeof data.message === 'string') {
                        return data.message;
                    }
                }
            }
        }

        return fallback;
    };

    const fetchData = useCallback(async () => {
        try {
            setLoading(true);

            const [rolesData, permissionsData] = await Promise.all([RoleStore.getRoles(), RoleStore.getPermissions()]);

            setRoles(rolesData);
            setPermissions(permissionsData);
        } catch {
            showFeedback('error', 'Unable to load roles and permissions.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // ==========================================
    // PERMISSION HELPERS
    // ==========================================

    const getModulePermissions = (module: string) => permissions.filter((permission) => permission.module === module && permission.is_active);

    const getViewPermission = (module: string) => getModulePermissions(module).find((permission) => permission.slug.endsWith('.view'));

    const normalizePermissions = (permissionIds: number[]) => {
        return permissionIds.filter((id) => {
            const permission = permissions.find((item) => item.id === id);

            if (!permission) return false;

            const viewPermission = getViewPermission(permission.module);

            return permission.slug.endsWith('.view') || (!!viewPermission && permissionIds.includes(viewPermission.id));
        });
    };

    // ==========================================
    // CREATE / EDIT ROLE
    // ==========================================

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
                await RoleStore.updateRole(editingId, roleData);
            } else {
                const createdRole = await RoleStore.createRole(roleData);
                roleId = createdRole.id;
            }

            if (roleId === null) return;

            await RoleStore.assignPermissions(roleId, { permission_ids });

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

    // ==========================================
    // ROLE STATUS
    // ==========================================

    const openStatusConfirmation = (role: Role) => {
        if (role.name === 'super_admin') return;

        setConfirmModal({
            show: true,
            role,
        });
    };

    const handleCancelConfirmation = () => {
        if (updatingStatus) return;

        setConfirmModal({
            show: false,
            role: null,
        });
    };

    const handleToggleStatus = async () => {
        const role = confirmModal.role;

        if (!role || role.name === 'super_admin') return;

        const newStatus = !role.is_active;

        try {
            setUpdatingStatus(true);

            await RoleStore.updateStatus(role.id, newStatus);

            setConfirmModal({
                show: false,
                role: null,
            });

            await fetchData();

            showFeedback('success', `Role ${newStatus ? 'activated' : 'deactivated'} successfully.`);
        } catch (error) {
            showFeedback('error', getErrorMessage(error, 'Unable to update role status.'));
        } finally {
            setUpdatingStatus(false);
        }
    };

    // ==========================================
    // PERMISSION SELECTION
    // ==========================================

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

            if (!current.permission_ids.includes(viewPermission.id)) {
                return current;
            }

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

    // ==========================================
    // GROUPED PERMISSIONS
    // ==========================================

    const groupedPermissions = permissions
        .filter((permission) => permission.is_active)
        .reduce<Record<string, Permission[]>>((groups, permission) => {
            groups[permission.module] ??= [];
            groups[permission.module].push(permission);

            return groups;
        }, {});

    return {
        // Data
        roles,
        permissions,
        loading,
        fetchData,

        // Form
        showModal,
        setShowModal,
        editingId,
        form,
        setForm,
        saving,
        isSuperAdmin,

        // Role actions
        openCreateModal,
        openEditModal,
        closeFormModal,
        handleSave,

        // Status confirmation
        confirmModal,
        updatingStatus,
        openStatusConfirmation,
        handleCancelConfirmation,
        handleToggleStatus,

        // Permission helpers
        getViewPermission,
        togglePermission,
        toggleModulePermissions,
        groupedPermissions,
    };
};
