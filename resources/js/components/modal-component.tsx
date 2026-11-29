import ButtonComponent from '@/components/button-component';
import { AlertTriangle } from 'lucide-react';

interface ModalComponentProps {
    show: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    confirmType?: 'primary' | 'danger' | 'success';
    loading?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

export default function ModalComponent({
    show,
    title,
    message,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    confirmType = 'primary',
    loading = false,
    onConfirm,
    onCancel,
}: ModalComponentProps) {
    if (!show) return null;

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
            <div className="bg-background w-full max-w-md space-y-5 rounded-xl p-6 shadow-xl">
                <div className="flex items-center gap-3">
                    <div className="rounded-full bg-yellow-100 p-3 text-yellow-600">
                        <AlertTriangle className="size-6" />
                    </div>

                    <h2 className="text-lg font-semibold">{title}</h2>
                </div>

                <p className="text-muted-foreground text-sm">{message}</p>

                <div className="flex justify-end gap-2">
                    <ButtonComponent text={cancelText} buttonType="outline" disabled={loading} onClick={onCancel} />

                    <ButtonComponent text={confirmText} buttonType={confirmType} loading={loading} loadingText="Please wait..." onClick={onConfirm} />
                </div>
            </div>
        </div>
    );
}
