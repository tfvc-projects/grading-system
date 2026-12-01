import api from '@/lib/api';

export interface Role {
    id: number;
    name: string;
}

export interface User {
    id: number;
    name: string;
    email: string;
    is_active: boolean;
    roles: Role[];
}

export interface UserFormData {
    name: string;
    email: string;
}

export interface AssignRolesData {
    role_ids: number[];
}

export const UserStore = {
    // Fetch users
    getUsers: async (): Promise<User[]> => {
        const response = await api.get('/users');
        return response.data.data;
    },

    // Fetch roles
    getRoles: async (): Promise<Role[]> => {
        const response = await api.get('/roles');
        return response.data.data;
    },

    // Create user
    createUser: async (data: UserFormData) => {
        return api.post('/users', data);
    },

    // Update user
    updateUser: async (id: number, data: UserFormData) => {
        return api.put(`/users/${id}`, data);
    },

    // Assign roles
    assignRoles: async (id: number, data: AssignRolesData) => {
        return api.put(`/users/${id}/roles`, data);
    },

    // Delete user
    deleteUser: async (id: number) => {
        return api.delete(`/users/${id}`);
    },

    // Activate / Deactivate user
    updateStatus: async (id: number, is_active: boolean) => {
        return api.patch(`/users/${id}/status`, { is_active });
    },

    // Reset password
    resetPassword: async (id: number) => {
        return api.patch(`/users/${id}/reset-password`);
    },
};
