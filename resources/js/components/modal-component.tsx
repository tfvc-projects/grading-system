import ButtonComponent from '@/components/button-component';
import { AlertTriangle, X } from 'lucide-react';
import type { ReactNode } from 'react';

interface ModalComponentProps {
    show: boolean;
    title: string;
    message?: string;
    children?: ReactNode;

    confirmText?: string;
    cancelText?: string;

    confirmType?: 'primary' | 'danger' | 'success';
    cancelType?: 'primary' | 'secondary' | 'outline' | 'danger';

    size?: 'sm' | 'md' | 'lg' | 'xl';

    showIcon?: boolean;
    showCloseButton?: boolean;
    loading?: boolean;

    onConfirm?: () => void;
    onCancel?: () => void;
}

export default function ModalComponent({
    show,
    title,
    message,
    children,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    confirmType = 'primary',
    cancelType = 'danger',
    size = 'md',
    showIcon = false,
    showCloseButton = false,
    loading = false,
    onConfirm,
    onCancel,
}: ModalComponentProps) {
    if (!show) return null;

    const widthClass = {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl',
    }[size];

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
            <div className={`bg-background w-full ${widthClass} space-y-5 rounded-xl p-6 shadow-xl`}>
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        {showIcon && (
                            <div className="rounded-full bg-yellow-100 p-3 text-yellow-600">
                                <AlertTriangle className="size-6" />
                            </div>
                        )}

                        <h2 className="text-lg font-semibold">{title}</h2>
                    </div>

                    {showCloseButton && (
                        <ButtonComponent
                            icon={X}
                            buttonType="ghost"
                            customClass="size-8 border-0 bg-transparent p-0 shadow-none hover:bg-transparent hover:text-red-500"
                            disabled={loading}
                            onClick={onCancel}
                        />
                    )}
                </div>

                {message && <p className="text-muted-foreground text-sm">{message}</p>}

                {children}

                {(onCancel || onConfirm) && (
                    <div className="flex justify-end gap-2">
                        {onCancel && <ButtonComponent text={cancelText} buttonType={cancelType} disabled={loading} onClick={onCancel} />}

                        {onConfirm && (
                            <ButtonComponent
                                text={confirmText}
                                buttonType={confirmType}
                                loading={loading}
                                loadingText="Please wait..."
                                onClick={onConfirm}
                            />
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
