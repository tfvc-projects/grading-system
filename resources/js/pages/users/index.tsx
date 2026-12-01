import ButtonComponent from '@/components/button-component';
import ModalComponent from '@/components/modal-component';
import TableComponent, { type TableColumn } from '@/components/table-component';
import AppLayout from '@/layouts/app-layout';
import api from '@/lib/api';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import type { AxiosError } from 'axios';
import { Ban, CheckCircle, Eye, KeyRound, Pencil, Plus, ShieldCheck, Trash2, UserCog, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import ViewUserModal from './view';

interface Role {
    id: number;
    name: string;
}

interface User {
    id: number;
    name: string;
    email: string;
    is_active: boolean;
    roles: Role[];
}

type ConfirmationAction = 'delete' | 'status' | 'reset';

interface ConfirmationState {
    show: boolean;
    user: User | null;
    action: ConfirmationAction | null;
}

interface ApiError {
    message?: string;
    errors?: Record<string, string[]>;
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'User Management',
        href: '/users',
    },
];

const showFeedback = (type: 'success' | 'error' | 'warning' | 'info', message: string) => {
    window.dispatchEvent(
        new CustomEvent('app:feedback', {
            detail: { type, message },
        }),
    );
};

const getErrorMessage = (error: unknown, fallback: string) => {
    const axiosError = error as AxiosError<ApiError>;
    return axiosError.response?.data?.message ?? fallback;
};

export default function UsersIndex() {
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewingUser, setViewingUser] = useState<User | null>(null);

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [updating, setUpdating] = useState(false);

    const [availableRoles, setAvailableRoles] = useState<Role[]>([]);
    const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);
    const [assigningUser, setAssigningUser] = useState<User | null>(null);
    const [assigning, setAssigning] = useState(false);

    const [search, setSearch] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [roleFilter, setRoleFilter] = useState('all');
    const [sortBy, setSortBy] = useState('name');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

    const [confirmModal, setConfirmModal] = useState<ConfirmationState>({
        show: false,
        user: null,
        action: null,
    });

    const [confirming, setConfirming] = useState(false);

    const filteredUsers = users.filter((user) => {
        const matchesSearch = user.name.toLowerCase().includes(search.toLowerCase()) || user.email.toLowerCase().includes(search.toLowerCase());

        const matchesRole = roleFilter === 'all' || user.roles.some((role) => role.id.toString() === roleFilter);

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
            valueA = a.roles
                .map((role) => role.name)
                .join(', ')
                .toLowerCase();
            valueB = b.roles
                .map((role) => role.name)
                .join(', ')
                .toLowerCase();
        }

        const result = valueA.localeCompare(valueB);

        return sortOrder === 'asc' ? result : -result;
    });

    const usersPerPage = 10;
    const totalPages = Math.ceil(sortedUsers.length / usersPerPage);
    const startIndex = (currentPage - 1) * usersPerPage;
    const paginatedUsers = sortedUsers.slice(startIndex, startIndex + usersPerPage);

    const fetchUsers = async () => {
        try {
            const response = await api.get('/users');
            setUsers(response.data.data);
            setCurrentPage(1);
        } catch (err) {
            showFeedback('error', getErrorMessage(err, 'Failed to load users.'));
        } finally {
            setLoading(false);
        }
    };

    const fetchRoles = async () => {
        try {
            const response = await api.get('/roles');
            setAvailableRoles(response.data.data);
        } catch (err) {
            showFeedback('error', getErrorMessage(err, 'Failed to load roles.'));
        }
    };

    useEffect(() => {
        fetchUsers();
        fetchRoles();
    }, []);

    const columns: TableColumn<User>[] = [
        {
            key: 'actions',
            label: 'Actions',
            headerClassName: 'w-[1%] whitespace-nowrap text-center px-2',
            className: 'w-[1%] whitespace-nowrap text-center px-2',
            render: (user) => {
                const isSuperAdmin = user.roles.some((role) => role.name === 'super_admin');

                const actions = [
                    {
                        label: 'View Details',
                        icon: Eye,
                        color: 'text-gray-600 hover:bg-gray-100',
                        onClick: () => setViewingUser(user),
                    },
                    {
                        label: 'Edit',
                        icon: Pencil,
                        color: 'text-blue-600 hover:bg-blue-50',
                        onClick: () => openEditModal(user),
                    },
                    {
                        label: 'Assign Roles',
                        icon: UserCog,
                        color: 'text-purple-600 hover:bg-purple-50',
                        onClick: () => openAssignRolesModal(user),
                    },
                    {
                        label: 'Reset Password',
                        icon: KeyRound,
                        color: 'text-teal-600 hover:bg-teal-50',
                        onClick: () => openConfirmation(user, 'reset'),
                    },
                    {
                        label: 'Delete',
                        icon: Trash2,
                        color: 'text-red-500 hover:bg-red-50',
                        onClick: () => openConfirmation(user, 'delete'),
                    },
                    {
                        label: user.is_active ? 'Deactivate' : 'Activate',
                        icon: user.is_active ? Ban : CheckCircle,
                        color: user.is_active ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50',
                        onClick: () => openConfirmation(user, 'status'),
                    },
                ];

                return (
                    <div className="flex items-center justify-center gap-1">
                        {isSuperAdmin ? (
                            <span className="group relative">
                                <ShieldCheck className="text-muted-foreground hover:bg-muted hover:text-foreground size-7 cursor-pointer rounded-md p-0.5 transition-colors" />

                                <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 rounded-lg bg-gray-900 px-3 py-2 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition-all duration-200 group-hover:opacity-100">
                                    Protected Account
                                    <span className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-gray-900" />
                                </span>
                            </span>
                        ) : (
                            actions.map((action) => (
                                <span key={action.label} className="group relative">
                                    <ButtonComponent
                                        icon={action.icon}
                                        buttonType="text"
                                        customClass={`size-8 rounded-md p-0 ${action.color}`}
                                        aria-label={action.label}
                                        onClick={action.onClick}
                                    />

                                    <span className="pointer-events-none absolute bottom-full left-0 z-[100] mb-2 translate-x-0 rounded-lg bg-gray-900 px-3 py-2 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition-all duration-200 group-hover:opacity-100">
                                        {action.label}
                                        <span className="absolute top-full left-4 border-[6px] border-transparent border-t-gray-900" />
                                    </span>
                                </span>
                            ))
                        )}
                    </div>
                );
            },
        },
        {
            key: 'name',
            label: 'Name',
            render: (user) => user.name,
        },
        {
            key: 'email',
            label: 'Email',
            render: (user) => user.email,
        },
        {
            key: 'roles',
            label: 'Roles',
            render: (user) => (user.roles.length > 0 ? user.roles.map((role) => role.name).join(', ') : 'No role assigned'),
        },
        {
            key: 'status',
            label: 'Status',
            render: (user) => (
                <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                        user.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}
                >
                    {user.is_active ? 'Active' : 'Inactive'}
                </span>
            ),
        },
    ];

    const openCreateModal = () => {
        setName('');
        setEmail('');
        setError('');
        setValidationErrors({});
        setEditingUser(null);
        setShowCreateModal(true);
    };

    const closeCreateModal = () => {
        if (saving || updating) return;

        setShowCreateModal(false);
        setEditingUser(null);
        setName('');
        setEmail('');
        setError('');
        setValidationErrors({});
    };

    const handleValidationErrors = (err: unknown) => {
        const axiosError = err as AxiosError<ApiError>;

        if (axiosError.response?.status === 422) {
            const errors = axiosError.response.data.errors ?? {};
            const formattedErrors: Record<string, string> = {};

            Object.keys(errors).forEach((key) => {
                formattedErrors[key] = errors[key][0];
            });

            setValidationErrors(formattedErrors);
            return true;
        }

        return false;
    };

    const handleCreateUser = async (e: FormEvent) => {
        e.preventDefault();

        setSaving(true);
        setError('');
        setValidationErrors({});

        try {
            await api.post('/users', { name, email });

            setShowCreateModal(false);
            setName('');
            setEmail('');

            showFeedback('success', 'User created successfully.');
            await fetchUsers();
        } catch (err) {
            if (!handleValidationErrors(err)) {
                showFeedback('error', getErrorMessage(err, 'Failed to create user.'));
            }
        } finally {
            setSaving(false);
        }
    };

    const openEditModal = (user: User) => {
        setEditingUser(user);
        setName(user.name);
        setEmail(user.email);
        setError('');
        setValidationErrors({});
        setShowCreateModal(false);
    };

    const handleUpdateUser = async (e: FormEvent) => {
        e.preventDefault();

        if (!editingUser) return;

        setUpdating(true);
        setError('');
        setValidationErrors({});

        try {
            await api.put(`/users/${editingUser.id}`, { name, email });

            setEditingUser(null);
            setName('');
            setEmail('');

            showFeedback('success', 'User updated successfully.');
            await fetchUsers();
        } catch (err) {
            if (!handleValidationErrors(err)) {
                showFeedback('error', getErrorMessage(err, 'Failed to update user.'));
            }
        } finally {
            setUpdating(false);
        }
    };

    const openAssignRolesModal = (user: User) => {
        setAssigningUser(user);
        setSelectedRoleIds(user.roles.map((role) => role.id));
        setError('');
    };

    const closeAssignRolesModal = () => {
        if (assigning) return;

        setAssigningUser(null);
        setSelectedRoleIds([]);
        setError('');
    };

    const handleAssignRoles = async (e: FormEvent) => {
        e.preventDefault();

        if (!assigningUser) return;

        setAssigning(true);
        setError('');

        try {
            await api.put(`/users/${assigningUser.id}/roles`, {
                role_ids: selectedRoleIds,
            });

            setAssigningUser(null);
            setSelectedRoleIds([]);

            showFeedback('success', 'User roles updated successfully.');
            await fetchUsers();
        } catch (err) {
            showFeedback('error', getErrorMessage(err, 'Failed to assign roles.'));
        } finally {
            setAssigning(false);
        }
    };

    const handleRoleChange = (roleId: number, checked: boolean) => {
        setSelectedRoleIds((current) => (checked ? [...current, roleId] : current.filter((id) => id !== roleId)));
    };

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
                await api.delete(`/users/${user.id}`);
                showFeedback('success', `User "${user.name}" deleted successfully.`);
            }

            if (action === 'status') {
                const newStatus = !user.is_active;

                await api.patch(`/users/${user.id}/status`, {
                    is_active: newStatus,
                });

                showFeedback('success', `User "${user.name}" ${newStatus ? 'activated' : 'deactivated'} successfully.`);
            }

            if (action === 'reset') {
                await api.patch(`/users/${user.id}/reset-password`);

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
        } catch (err) {
            const fallback =
                action === 'delete' ? 'Failed to delete user.' : action === 'status' ? 'Failed to update user status.' : 'Failed to reset password.';

            showFeedback('error', getErrorMessage(err, fallback));
        } finally {
            setConfirming(false);
        }
    };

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

    const confirmationButtonType = confirmModal.action === 'delete' || confirmModal.user?.is_active ? 'danger' : 'success';

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="User Management" />

            <div className="flex h-full flex-1 flex-col gap-4 rounded-xl p-4">
                <div>
                    <h1 className="text-2xl font-semibold">User Management</h1>
                    <p className="text-muted-foreground text-sm">Manage system users and their assigned roles.</p>
                </div>

                <div className="space-y-0">
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4">
                        <div>
                            <h2 className="font-semibold">Users List</h2>
                            <p className="text-muted-foreground text-sm">{filteredUsers.length} user(s) found</p>
                        </div>

                        <div className="flex flex-1 flex-wrap items-center justify-end gap-3">
                            <select
                                value={roleFilter}
                                onChange={(e) => {
                                    setRoleFilter(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className="bg-background rounded-md border px-3 py-2 text-sm"
                            >
                                <option value="all">All Roles</option>
                                {availableRoles
                                    .filter((role) => role.name !== 'super_admin')
                                    .map((role) => (
                                        <option key={role.id} value={role.id}>
                                            {role.name}
                                        </option>
                                    ))}
                            </select>

                            <select
                                value={sortBy}
                                onChange={(e) => {
                                    setSortBy(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className="bg-background rounded-md border px-3 py-2 text-sm"
                            >
                                <option value="name">Sort by Name</option>
                                <option value="email">Sort by Email</option>
                                <option value="role">Sort by Role</option>
                            </select>

                            <select
                                value={sortOrder}
                                onChange={(e) => {
                                    setSortOrder(e.target.value as 'asc' | 'desc');
                                    setCurrentPage(1);
                                }}
                                className="bg-background rounded-md border px-3 py-2 text-sm"
                            >
                                <option value="asc">Ascending (A–Z)</option>
                                <option value="desc">Descending (Z–A)</option>
                            </select>

                            <input
                                type="text"
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setCurrentPage(1);
                                }}
                                placeholder="Search name or email..."
                                className="bg-background w-full max-w-xs rounded-md border px-3 py-2 text-sm"
                            />

                            <ButtonComponent text="Add User" icon={Plus} buttonType="primary" onClick={openCreateModal} />
                        </div>
                    </div>

                    {loading ? (
                        <p className="text-muted-foreground p-4 text-sm">Loading users...</p>
                    ) : (
                        <div className="overflow-x-auto">
                            <TableComponent
                                columns={columns}
                                data={paginatedUsers}
                                getRowKey={(user) => user.id}
                                loading={loading}
                                emptyMessage="No users found."
                                pagination={{
                                    enabled: true,
                                    currentPage,
                                    totalPages,
                                    totalRecords: filteredUsers.length,
                                    pageSize: usersPerPage,
                                    onPageChange: setCurrentPage,
                                }}
                            />
                        </div>
                    )}
                </div>
            </div>

            {(showCreateModal || editingUser) && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-background w-full max-w-md rounded-xl p-6 shadow-lg">
                        <div className="mb-5 flex items-center justify-between">
                            <h2 className="text-xl font-semibold">{editingUser ? 'Edit User' : 'Add New User'}</h2>

                            <ButtonComponent
                                icon={X}
                                buttonType="ghost"
                                customClass="size-8 border-0 bg-transparent p-0 shadow-none hover:border-0 hover:bg-transparent hover:text-red-500"
                                disabled={saving || updating}
                                onClick={closeCreateModal}
                            />
                        </div>

                        <form onSubmit={editingUser ? handleUpdateUser : handleCreateUser} className="space-y-4">
                            {error && <div className="bg-destructive/10 text-destructive rounded-md p-3 text-sm">{error}</div>}

                            <div>
                                <label className="mb-1 block text-sm font-medium">Full Name</label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Enter full name"
                                    required
                                    className="bg-background focus:ring-primary w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2"
                                />
                                {validationErrors.name && <p className="text-destructive mt-1 text-xs">{validationErrors.name}</p>}
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium">Email Address</label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="Enter email address"
                                    required
                                    className="bg-background focus:ring-primary w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2"
                                />
                                {validationErrors.email && <p className="text-destructive mt-1 text-xs">{validationErrors.email}</p>}
                            </div>

                            <div className="flex justify-end gap-2 pt-3">
                                <ButtonComponent text="Cancel" buttonType="danger" disabled={saving || updating} onClick={closeCreateModal} />

                                <ButtonComponent
                                    text="Save"
                                    buttonType="success"
                                    loading={saving || updating}
                                    loadingText="Saving..."
                                    type="submit"
                                />
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {assigningUser && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-background w-full max-w-md rounded-xl p-4 shadow-lg">
                        <div className="mb-5 flex items-center justify-between">
                            <h2 className="text-xl font-semibold">Assign Roles</h2>

                            <ButtonComponent
                                icon={X}
                                buttonType="ghost"
                                customClass="size-8 border-0 bg-transparent p-0 shadow-none hover:border-0 hover:bg-transparent hover:text-red-500"
                                disabled={assigning}
                                onClick={closeAssignRolesModal}
                            />
                        </div>

                        <form onSubmit={handleAssignRoles} className="space-y-4">
                            <div className="space-y-3">
                                {availableRoles.filter((role) => role.name !== 'super_admin').length > 0 ? (
                                    availableRoles
                                        .filter((role) => role.name !== 'super_admin')
                                        .map((role) => (
                                            <label key={role.id} className="flex items-center gap-3 rounded-md border p-3">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedRoleIds.includes(role.id)}
                                                    onChange={(e) => handleRoleChange(role.id, e.target.checked)}
                                                />
                                                <span className="text-sm font-medium">{role.name}</span>
                                            </label>
                                        ))
                                ) : (
                                    <div className="text-muted-foreground flex items-center justify-center rounded-lg border border-dashed p-8">
                                        No record found.
                                    </div>
                                )}
                            </div>

                            {availableRoles.some((role) => role.name !== 'super_admin') && (
                                <div className="flex justify-end gap-2 pt-3">
                                    <ButtonComponent text="Cancel" buttonType="danger" disabled={assigning} onClick={closeAssignRolesModal} />

                                    <ButtonComponent text="Save" buttonType="success" loading={assigning} loadingText="Saving..." type="submit" />
                                </div>
                            )}
                        </form>
                    </div>
                </div>
            )}

            <ModalComponent
                show={confirmModal.show}
                title={confirmationTitle}
                message={confirmationMessage}
                confirmText={confirmationButtonText}
                confirmType={confirmationButtonType as 'danger' | 'success'}
                loading={confirming}
                onConfirm={handleConfirmAction}
                onCancel={closeConfirmation}
            />

            <ViewUserModal show={!!viewingUser} user={viewingUser} onClose={() => setViewingUser(null)} />
        </AppLayout>
    );
}
