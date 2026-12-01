
import { useEffect, useState, type FormEvent } from 'react';
import type { AxiosError } from 'axios';
import { UserStore, type Role, type User } from './store';

interface ApiError {
    message?: string;
    errors?: Record<string, string[]>;
}

type ConfirmationAction = 'delete' | 'status' | 'reset';

interface ConfirmationState {
    show: boolean;
    user: User | null;
    action: ConfirmationAction | null;
}

const showFeedback = (type: 'success' | 'error' | 'warning' | 'info', message: string) => {
    window.dispatchEvent(
        new CustomEvent('app:feedback', {
            detail: { type, message },
        }),
    );
};

const getErrorMessage = (error: unknown, fallback: string): string => {
    const axiosError = error as AxiosError<ApiError>;
    return axiosError.response?.data?.message ?? fallback;
};

export function useUsers() {
    // ==========================================
    // STATES
    // ==========================================

    const [users, setUsers] = useState<User[]>([]);
    const [availableRoles, setAvailableRoles] = useState<Role[]>([]);
    const [loading, setLoading] = useState(true);

    const [viewingUser, setViewingUser] = useState<User | null>(null);

    // Create / Edit User
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [saving, setSaving] = useState(false);
    const [updating, setUpdating] = useState(false);
    const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

    // Assign Roles
    const [assigningUser, setAssigningUser] = useState<User | null>(null);
    const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);
    const [assigning, setAssigning] = useState(false);

    // Confirmation
    const [confirmModal, setConfirmModal] = useState<ConfirmationState>({
        show: false,
        user: null,
        action: null,
    });
    const [confirming, setConfirming] = useState(false);

    // Search / Filter / Sorting / Pagination
    const [search, setSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [roleFilter, setRoleFilter] = useState('all');
    const [sortBy, setSortBy] = useState('name');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

    // ==========================================
    // DATA FETCHING
    // ==========================================

    const fetchUsers = async () => {
        try {
            const data = await UserStore.getUsers();
            setUsers(data);
            setCurrentPage(1);
        } catch (error) {
            showFeedback('error', getErrorMessage(error, 'Failed to load users.'));
        } finally {
            setLoading(false);
        }
    };

    const fetchRoles = async () => {
        try {
            const data = await UserStore.getRoles();
            setAvailableRoles(data);
        } catch (error) {
            showFeedback('error', getErrorMessage(error, 'Failed to load roles.'));
        }
    };

    useEffect(() => {
        fetchUsers();
        fetchRoles();
    }, []);

    // ==========================================
    // SEARCH / FILTER / SORT / PAGINATION
    // ==========================================

    const filteredUsers = users.filter((user) => {
        const matchesSearch =
            user.name.toLowerCase().includes(search.toLowerCase()) ||
            user.email.toLowerCase().includes(search.toLowerCase());

        const matchesRole =
            roleFilter === 'all' ||
            user.roles.some((role) => role.id.toString() === roleFilter);

        return matchesSearch && matchesRole;
    });

    const sortedUsers = [...filteredUsers].sort((a, b) => {
        let valueA = '';
        let valueB = '';

        if (sortBy === 'name') {
            valueA = a.name.toLowerCase();
            valueB = b.name.toLowerCase();
        } else if (sortBy === 'email') {
            valueA = a.email.toLowerCase();
            valueB = b.email.toLowerCase();
        } else if (sortBy === 'role') {
            valueA = a.roles.map((role) => role.name).join(', ').toLowerCase();
            valueB = b.roles.map((role) => role.name).join(', ').toLowerCase();
        }

        const result = valueA.localeCompare(valueB);
        return sortOrder === 'asc' ? result : -result;
    });

    const usersPerPage = 10;
    const totalPages = Math.ceil(sortedUsers.length / usersPerPage);
    const startIndex = (currentPage - 1) * usersPerPage;
    const paginatedUsers = sortedUsers.slice(startIndex, startIndex + usersPerPage);

    // ==========================================
    // VALIDATION
    // ==========================================

    const handleValidationErrors = (error: unknown): boolean => {
        const axiosError = error as AxiosError<ApiError>;

        if (axiosError.response?.status !== 422) {
            return false;
        }

        const errors = axiosError.response.data.errors ?? {};
        const formattedErrors: Record<string, string> = {};

        Object.keys(errors).forEach((key) => {
            formattedErrors[key] = errors[key][0];
        });

        setValidationErrors(formattedErrors);
        return true;
    };

    // ==========================================
    // CREATE USER
    // ==========================================

    const openCreateModal = () => {
        setName('');
        setEmail('');
        setEditingUser(null);
        setValidationErrors({});
        setShowCreateModal(true);
    };

    const closeCreateModal = () => {
        if (saving || updating) return;

        setShowCreateModal(false);
        setEditingUser(null);
        setName('');
        setEmail('');
        setValidationErrors({});
    };

    const handleCreateUser = async (event: FormEvent) => {
        event.preventDefault();

        setSaving(true);
        setValidationErrors({});

        try {
            await UserStore.createUser({ name, email });

            setShowCreateModal(false);
            setName('');
            setEmail('');

            showFeedback('success', 'User created successfully.');
            await fetchUsers();
        } catch (error) {
            if (!handleValidationErrors(error)) {
                showFeedback('error', getErrorMessage(error, 'Failed to create user.'));
            }
        } finally {
            setSaving(false);
        }
    };

    // ==========================================
    // EDIT USER
    // ==========================================

    const openEditModal = (user: User) => {
        setEditingUser(user);
        setName(user.name);
        setEmail(user.email);
        setValidationErrors({});
        setShowCreateModal(false);
    };

    const handleUpdateUser = async (event: FormEvent) => {
        event.preventDefault();

        if (!editingUser) return;

        setUpdating(true);
        setValidationErrors({});

        try {
            await UserStore.updateUser(editingUser.id, { name, email });

            setEditingUser(null);
            setName('');
            setEmail('');

            showFeedback('success', 'User updated successfully.');
            await fetchUsers();
        } catch (error) {
            if (!handleValidationErrors(error)) {
                showFeedback('error', getErrorMessage(error, 'Failed to update user.'));
            }
        } finally {
            setUpdating(false);
        }
    };

    // ==========================================
    // ASSIGN ROLES
    // ==========================================

    const openAssignRolesModal = (user: User) => {
        setAssigningUser(user);
        setSelectedRoleIds(user.roles.map((role) => role.id));
    };

    const closeAssignRolesModal = () => {
        if (assigning) return;

        setAssigningUser(null);
        setSelectedRoleIds([]);
    };

    const handleRoleChange = (roleId: number, checked: boolean) => {
        setSelectedRoleIds((current) =>
            checked
                ? [...current, roleId]
                : current.filter((id) => id !== roleId),
        );
    };

    const handleAssignRoles = async (event: FormEvent) => {
        event.preventDefault();

        if (!assigningUser) return;

        setAssigning(true);

        try {
            await UserStore.assignRoles(assigningUser.id, {
                role_ids: selectedRoleIds,
            });

            setAssigningUser(null);
            setSelectedRoleIds([]);

            showFeedback('success', 'User roles updated successfully.');
            await fetchUsers();
        } catch (error) {
            showFeedback('error', getErrorMessage(error, 'Failed to assign roles.'));
        } finally {
            setAssigning(false);
        }
    };

    // ==========================================
    // CONFIRMATION ACTIONS
    // ==========================================

    const openConfirmation = (user: User, action: ConfirmationAction) => {
        setConfirmModal({
            show: true,
            user,
            action,
        });
    };

    const closeConfirmation = () => {
        if (confirming) return;

        setConfirmModal({
            show: false,
            user: null,
            action: null,
        });
    };

    const handleConfirmAction = async () => {
        const user = confirmModal.user;
        const action = confirmModal.action;

        if (!user || !action) return;

        try {
            setConfirming(true);

            if (action === 'delete') {
                await UserStore.deleteUser(user.id);
                showFeedback('success', `User "${user.name}" deleted successfully.`);
            }

            if (action === 'status') {
                const newStatus = !user.is_active;

                await UserStore.updateStatus(user.id, newStatus);

                showFeedback(
                    'success',
                    `User "${user.name}" ${newStatus ? 'activated' : 'deactivated'} successfully.`,
                );
            }

            if (action === 'reset') {
                await UserStore.resetPassword(user.id);
                showFeedback('success', 'Password reset successfully. Default password: Tfvc@2026');
            }

            setConfirmModal({
                show: false,
                user: null,
                action: null,
            });

            if (action !== 'reset') {
                await fetchUsers();
            }
        } catch (error) {
            const fallback =
                action === 'delete'
                    ? 'Failed to delete user.'
                    : action === 'status'
                      ? 'Failed to update user status.'
                      : 'Failed to reset password.';

            showFeedback('error', getErrorMessage(error, fallback));
        } finally {
            setConfirming(false);
        }
    };

    // ==========================================
    // CONFIRMATION MODAL CONTENT
    // ==========================================

    const confirmationTitle =
        confirmModal.action === 'delete'
            ? 'Delete User?'
            : confirmModal.action === 'reset'
              ? 'Reset Password?'
              : `${confirmModal.user?.is_active ? 'Deactivate' : 'Activate'} User?`;

    const confirmationMessage =
        confirmModal.action === 'delete'
            ? `Are you sure you want to delete "${confirmModal.user?.name}"? This action cannot be undone.`
            : confirmModal.action === 'reset'
              ? `Are you sure you want to reset the password for "${confirmModal.user?.name}"?`
              : `Are you sure you want to ${confirmModal.user?.is_active ? 'deactivate' : 'activate'} "${confirmModal.user?.name}"?`;

    const confirmationButtonText =
        confirmModal.action === 'delete'
            ? 'Delete'
            : confirmModal.action === 'reset'
              ? 'Reset Password'
              : confirmModal.user?.is_active
                ? 'Deactivate'
                : 'Activate';

    const confirmationButtonType =
        confirmModal.action === 'delete' || confirmModal.user?.is_active
            ? 'danger'
            : 'success';

    return {
        // Data
        users,
        availableRoles,
        loading,
        fetchUsers,
        fetchRoles,

        // View User
        viewingUser,
        setViewingUser,

        // Create / Edit User
        showCreateModal,
        editingUser,
        name,
        setName,
        email,
        setEmail,
        saving,
        updating,
        validationErrors,
        openCreateModal,
        closeCreateModal,
        handleCreateUser,
        openEditModal,
        handleUpdateUser,

        // Assign Roles
        assigningUser,
        selectedRoleIds,
        assigning,
        openAssignRolesModal,
        closeAssignRolesModal,
        handleRoleChange,
        handleAssignRoles,

        // Confirmation
        confirmModal,
        confirming,
        openConfirmation,
        closeConfirmation,
        handleConfirmAction,
        confirmationTitle,
        confirmationMessage,
        confirmationButtonText,
        confirmationButtonType,

        // Search / Filter / Sort / Pagination
        search,
        setSearch,
        currentPage,
        setCurrentPage,
        roleFilter,
        setRoleFilter,
        sortBy,
        setSortBy,
        sortOrder,
        setSortOrder,
        filteredUsers,
        totalPages,
        usersPerPage,
        paginatedUsers,
    };
}
