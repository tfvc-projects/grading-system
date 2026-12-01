import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Loader2, type LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

type ButtonType = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success' | 'info' | 'text';

type ButtonComponentProps = Omit<ComponentProps<typeof Button>, 'children' | 'variant'> & {
    text?: string;
    icon?: LucideIcon;
    iconPosition?: 'left' | 'right';
    loading?: boolean;
    loadingText?: string;
    buttonType?: ButtonType;
    customClass?: string;
};

const buttonVariants: Record<ButtonType, ComponentProps<typeof Button>['variant']> = {
    primary: 'default',
    secondary: 'secondary',
    outline: 'outline',
    ghost: 'ghost',
    danger: 'destructive',
    success: 'default',
    info: 'default',
    text: 'ghost',
};

export default function ButtonComponent({
    text,
    icon: Icon,
    iconPosition = 'left',
    loading = false,
    loadingText,
    disabled,
    className,
    buttonType = 'primary',
    customClass,
    ...props
}: ButtonComponentProps) {
    return (
        <Button
            {...props}
            variant={buttonVariants[buttonType]}
            disabled={disabled || loading}
            className={cn(
                'cursor-pointer gap-2',
                buttonType === 'success' && 'bg-green-600 px-8 text-white hover:bg-green-700',
                buttonType === 'danger' && 'bg-red-100 text-red-500 hover:bg-red-200',
                buttonType === 'info' && 'bg-blue-100 text-blue-600 hover:bg-blue-200',
                buttonType === 'text' && 'h-auto rounded-none bg-transparent p-0 shadow-none hover:bg-transparent',
                customClass,
                className,
            )}
        >
            {loading ? <Loader2 className="size-4 animate-spin" /> : iconPosition === 'left' && Icon && <Icon className="size-4" />}

            {loading ? (loadingText ?? text) : text}

            {!loading && iconPosition === 'right' && Icon && <Icon className="size-4" />}
        </Button>
    );
}
