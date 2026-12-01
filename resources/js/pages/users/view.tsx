import ModalComponent from '@/components/modal-component';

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

interface ViewUserModalProps {
    show: boolean;
    user: User | null;
    onClose: () => void;
}

export default function ViewUserModal({ show, user, onClose }: ViewUserModalProps) {
    return (
        <ModalComponent show={show} title="Account Information" size="lg" showCloseButton cancelText="Close" onCancel={onClose}>
            {user && (
                <div className="space-y-4">
                    <div>
                        <p className="text-muted-foreground text-xs">User ID</p>
                        <p className="font-medium">{user.id}</p>
                    </div>

                    <div>
                        <p className="text-muted-foreground text-xs">Full Name</p>
                        <p className="font-medium">{user.name}</p>
                    </div>

                    <div>
                        <p className="text-muted-foreground text-xs">Email Address</p>
                        <p className="font-medium">{user.email}</p>
                    </div>

                    <div>
                        <p className="text-muted-foreground mb-2 text-xs">Assigned Roles</p>

                        <div className="flex flex-wrap gap-2">
                            {user.roles.length > 0 ? (
                                user.roles.map((role) => (
                                    <span key={role.id} className="bg-primary/10 text-primary rounded-full px-3 py-1 text-xs font-medium">
                                        {role.name}
                                    </span>
                                ))
                            ) : (
                                <span className="text-muted-foreground text-sm">No role assigned</span>
                            )}
                        </div>
                    </div>

                    <div>
                        <p className="text-muted-foreground text-xs">Account Status</p>

                        <span
                            className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-medium ${
                                user.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                            }`}
                        >
                            {user.is_active ? 'Active' : 'Inactive'}
                        </span>
                    </div>
                </div>
            )}
        </ModalComponent>
    );
}
