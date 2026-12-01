import api from '@/lib/api';

export interface Permission {
    id: number;
    name: string;
    slug: string;
    module: string;
    description: string | null;
    is_active: boolean;
}

export interface SyncResult {
    total: number;
    created: number;
    existing: number;
}

export const PermissionStore = {
    // Fetch all permissions
    getPermissions: async (): Promise<Permission[]> => {
        const response = await api.get('/permissions');
        return response.data.data;
    },

    // Synchronize permissions from API controllers
    syncPermissions: async (): Promise<{
        data: SyncResult;
        message?: string;
    }> => {
        const response = await api.post('/permissions/sync');

        return {
            data: response.data.data,
            message: response.data.message,
        };
    },

    // Activate / Deactivate permission
    updateStatus: async (id: number, is_active: boolean) => {
        return api.patch(`/permissions/${id}`, { is_active });
    },
};
