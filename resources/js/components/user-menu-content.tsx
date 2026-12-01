import { DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { UserInfo } from '@/components/user-info';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { type User } from '@/types';
import { router } from '@inertiajs/react';
import { LogOut, Settings } from 'lucide-react';

interface UserMenuContentProps {
    user: User;
}

export function UserMenuContent({ user }: UserMenuContentProps) {
    const cleanup = useMobileNavigation();

    const userRoles =
        (
            user as User & {
                roles?: { name: string }[];
            }
        ).roles ?? [];

    const isSuperAdmin = userRoles.some((role) => role.name === 'super_admin');

    const handleLogout = (event: Event) => {
        event.preventDefault();

        cleanup();

        router.post(
            route('logout'),
            {},
            {
                onSuccess: () => {
                    window.location.replace('/');
                },
            },
        );
    };

    return (
        <>
            <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <UserInfo user={user} showEmail={true} />
                </div>
            </DropdownMenuLabel>

            {isSuperAdmin && (
                <>
                    <DropdownMenuSeparator />

                    <DropdownMenuGroup>
                        <DropdownMenuItem asChild>
                            <a className="block w-full" href={route('profile.edit')} onClick={cleanup}>
                                <Settings className="mr-2" />
                                Settings
                            </a>
                        </DropdownMenuItem>
                    </DropdownMenuGroup>
                </>
            )}

            <DropdownMenuSeparator />

            <DropdownMenuItem onSelect={handleLogout}>
                <LogOut className="mr-2" />
                Log out
            </DropdownMenuItem>
        </>
    );
}
