import ButtonComponent from '@/components/button-component';
import LoadingComponent from '@/components/loading-component';
import ModalComponent from '@/components/modal-component';
import TableComponent, { type TableColumn } from '@/components/table-component';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';
import type { AxiosError } from 'axios';
import { Ban, CheckCircle, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PermissionStore, type Permission, type SyncResult } from './store';

interface ApiError {
    message?: string;
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Permission Maintenance',
        href: '/permissions',
    },
];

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

export default function PermissionMaintenance() {
    // ==========================================
    // STATES
    // ==========================================

    const [permissions, setPermissions] = useState<Permission[]>([]);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);
    const [updating, setUpdating] = useState(false);

    // Search and Filter
    const [search, setSearch] = useState('');
    const [selectedModule, setSelectedModule] = useState('all');

    // Sync Results
    const [syncResult, setSyncResult] = useState<SyncResult | null>(null);

    // Confirmation Modal
    const [confirmModal, setConfirmModal] = useState<{
        show: boolean;
        permission: Permission | null;
    }>({
        show: false,
        permission: null,
    });

    // ==========================================
    // DATA FETCHING
    // ==========================================

    const fetchPermissions = async () => {
        try {
            setLoading(true);

            const data = await PermissionStore.getPermissions();
            setPermissions(data);
        } catch (error) {
            showFeedback('error', getErrorMessage(error, 'Unable to load permissions.'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPermissions();
    }, []);

    // ==========================================
    // SEARCH AND FILTER
    // ==========================================

    const modules = [...new Set(permissions.map((permission) => permission.module))];

    const filteredPermissions = permissions.filter((permission) => {
        const matchesSearch =
            permission.name.toLowerCase().includes(search.toLowerCase()) || permission.slug.toLowerCase().includes(search.toLowerCase());

        const matchesModule = selectedModule === 'all' || permission.module === selectedModule;

        return matchesSearch && matchesModule;
    });

    // ==========================================
    // SYNC CONTROLLERS
    // ==========================================

    const handleSync = async () => {
        try {
            setSyncing(true);
            setSyncResult(null);

            const response = await PermissionStore.syncPermissions();

            setSyncResult(response.data);

            showFeedback('success', response.message ?? 'Permissions synchronized successfully.');

            await fetchPermissions();
        } catch (error) {
            showFeedback('error', getErrorMessage(error, 'Unable to synchronize permissions.'));
        } finally {
            setSyncing(false);
        }
    };

    // ==========================================
    // ACTIVATE / DEACTIVATE
    // ==========================================

    const openStatusConfirmation = (permission: Permission) => {
        setConfirmModal({
            show: true,
            permission,
        });
    };

    const handleCancelConfirmation = () => {
        if (updating) return;

        setConfirmModal({
            show: false,
            permission: null,
        });
    };

    const handleConfirmStatus = async () => {
        const permission = confirmModal.permission;

        if (!permission) return;

        const newStatus = !permission.is_active;
        const action = newStatus ? 'activate' : 'deactivate';

        try {
            setUpdating(true);

            await PermissionStore.updateStatus(permission.id, newStatus);

            setConfirmModal({
                show: false,
                permission: null,
            });

            await fetchPermissions();

            showFeedback('success', `Permission ${action}d successfully.`);
        } catch (error) {
            showFeedback('error', getErrorMessage(error, `Unable to ${action} permission.`));
        } finally {
            setUpdating(false);
        }
    };

    // ==========================================
    // TABLE COLUMNS
    // ==========================================

    const columns: TableColumn<Permission>[] = [
        {
            key: 'actions',
            label: 'Actions',
            headerClassName: 'w-[140px] min-w-[140px] whitespace-nowrap text-center px-4',
            className: 'w-[140px] min-w-[140px] whitespace-nowrap text-center px-4',
            render: (permission) => (
                <div className="flex items-center justify-center gap-3">
                    <span className="group relative">
                        <ButtonComponent
                            icon={permission.is_active ? Ban : CheckCircle}
                            buttonType="text"
                            customClass={`size-8 rounded-md p-0 ${
                                permission.is_active ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'
                            }`}
                            aria-label={permission.is_active ? 'Deactivate' : 'Activate'}
                            onClick={() => openStatusConfirmation(permission)}
                        />

                        <span className="pointer-events-none absolute bottom-full left-1/2 z-[100] mb-2 min-w-max -translate-x-1/2 rounded-lg bg-gray-900 px-3 py-2 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg transition group-hover:opacity-100">
                            {permission.is_active ? 'Deactivate' : 'Activate'}
                            <span className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-gray-900" />
                        </span>
                    </span>
                </div>
            ),
        },
        {
            key: 'name',
            label: 'Permission',
            render: (permission) => (
                <div>
                    <div className="font-medium">{permission.name}</div>
                    <div className="text-muted-foreground text-xs">{permission.description || '-'}</div>
                </div>
            ),
        },
        {
            key: 'slug',
            label: 'Slug',
            render: (permission) => permission.slug,
        },
        {
            key: 'module',
            label: 'Module',
            render: (permission) => permission.module,
        },
        {
            key: 'status',
            label: 'Status',
            render: (permission) => (
                <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                        permission.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }`}
                >
                    {permission.is_active ? 'Active' : 'Inactive'}
                </span>
            ),
        },
    ];

    // ==========================================
    // CONFIRMATION MODAL
    // ==========================================

    const statusModal = {
        show: confirmModal.show,
        title: `${confirmModal.permission?.is_active ? 'Deactivate' : 'Activate'} Permission?`,
        message: `Are you sure you want to ${confirmModal.permission?.is_active ? 'deactivate' : 'activate'} "${confirmModal.permission?.name}"?`,
        confirmText: confirmModal.permission?.is_active ? 'Deactivate' : 'Activate',
        confirmType: (confirmModal.permission?.is_active ? 'danger' : 'success') as 'danger' | 'success',
        loading: updating,
        onConfirm: handleConfirmStatus,
        onCancel: handleCancelConfirmation,
    };

    // ==========================================
    // UI
    // ==========================================

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Permission Maintenance" />

            <div className="flex h-full flex-1 flex-col gap-4 rounded-xl p-4">
                {/* Page Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold">Permission Maintenance</h1>
                        <p className="text-muted-foreground mt-1 text-sm">Automatically discover permissions from API controllers.</p>
                    </div>

                    <ButtonComponent text="Sync Controllers" icon={RefreshCw} loading={syncing} loadingText="Synchronizing..." onClick={handleSync} />
                </div>

                {/* Sync Results */}
                {syncResult && (
                    <div className="grid gap-3 sm:grid-cols-3">
                        <div className="rounded-lg border p-4">
                            <p className="text-muted-foreground text-sm">Total Discovered</p>
                            <p className="text-2xl font-bold">{syncResult.total}</p>
                        </div>

                        <div className="rounded-lg border p-4">
                            <p className="text-muted-foreground text-sm">Newly Created</p>
                            <p className="text-2xl font-bold text-green-600">{syncResult.created}</p>
                        </div>

                        <div className="rounded-lg border p-4">
                            <p className="text-muted-foreground text-sm">Already Existing</p>
                            <p className="text-2xl font-bold">{syncResult.existing}</p>
                        </div>
                    </div>
                )}

                {/* Search and Module Filter */}
                <div className="flex flex-wrap gap-3">
                    <input
                        type="text"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search permissions..."
                        className="w-full rounded-lg border px-3 py-2 sm:w-72"
                    />

                    <select
                        value={selectedModule}
                        onChange={(event) => setSelectedModule(event.target.value)}
                        className="rounded-lg border px-3 py-2"
                    >
                        <option value="all">All Modules</option>

                        {modules.map((module) => (
                            <option key={module} value={module}>
                                {module}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Permissions Table */}
                {loading ? (
                    <LoadingComponent loading={loading} loadingType="skeleton" type="table" actionCount={1} items={8} />
                ) : (
                    <TableComponent
                        columns={columns}
                        data={filteredPermissions}
                        getRowKey={(permission) => permission.id}
                        emptyMessage="No permissions found."
                    />
                )}
            </div>

            {/* Status Confirmation */}
            <ModalComponent {...statusModal} />
        </AppLayout>
    );
}
