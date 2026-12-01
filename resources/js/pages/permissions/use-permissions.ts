import { useCallback, useEffect, useState } from 'react';
import { PermissionStore, type Permission, type SyncResult } from './store';

interface ApiError {
    message?: string;
}

type FeedbackType = 'success' | 'error' | 'warning' | 'info';

const showFeedback = (type: FeedbackType, message: string) => {
    window.dispatchEvent(
        new CustomEvent('app:feedback', {
            detail: { type, message },
        }),
    );
};

const getErrorMessage = (error: unknown, fallback: string): string => {
    const axiosError = error as {
        response?: {
            data?: ApiError;
        };
    };

    return axiosError.response?.data?.message ?? fallback;
};

export const usePermissions = () => {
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

    const fetchPermissions = useCallback(async () => {
        try {
            setLoading(true);

            const data = await PermissionStore.getPermissions();
            setPermissions(data);
        } catch (error) {
            showFeedback('error', getErrorMessage(error, 'Unable to load permissions.'));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchPermissions();
    }, [fetchPermissions]);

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

    return {
        // Data
        permissions,
        loading,

        // Search and Filter
        search,
        setSearch,
        selectedModule,
        setSelectedModule,
        modules,
        filteredPermissions,

        // Sync
        syncing,
        syncResult,
        handleSync,

        // Status Confirmation
        confirmModal,
        updating,
        openStatusConfirmation,
        handleCancelConfirmation,
        handleConfirmStatus,
    };
};
