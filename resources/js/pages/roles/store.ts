import api from '@/lib/api';

export interface Permission {
    id: number;
    name: string;
    slug: string;
    module: string;
    is_active: boolean;
}

export interface Role {
    id: number;
    name: string;
    description: string | null;
    is_active: boolean;
    permissions: Permission[];
}

export interface RoleFormData {
    name: string;
    description: string;
    is_active: boolean;
}

export interface AssignPermissionsData {
    permission_ids: number[];
}

export const RoleStore = {
    getRoles: async (): Promise<Role[]> => {
        const response = await api.get('/roles');
        return response.data.data;
    },

    getPermissions: async (): Promise<Permission[]> => {
        const response = await api.get('/permissions');
        return response.data.data;
    },

    createRole: async (data: RoleFormData): Promise<Role> => {
        const response = await api.post('/roles', data);
        return response.data.data;
    },

    updateRole: async (id: number, data: RoleFormData) => {
        return api.put(`/roles/${id}`, data);
    },

    assignPermissions: async (id: number, data: AssignPermissionsData) => {
        return api.put(`/roles/${id}/permissions`, data);
    },

    updateStatus: async (id: number, is_active: boolean) => {
        return api.patch(`/roles/${id}`, { is_active });
    },
};
