import { cn } from '@/lib/utils';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

export type FeedbackType = 'success' | 'error' | 'warning' | 'info';

interface FeedbackState {
    type: FeedbackType;
    message: string;
}

interface FeedbackComponentProps {
    duration?: number;
}

const feedbackStyles = {
    success: {
        icon: CheckCircle2,
        className: 'border-green-200 bg-green-50 text-green-700',
    },
    error: {
        icon: XCircle,
        className: 'border-red-200 bg-red-50 text-red-700',
    },
    warning: {
        icon: AlertTriangle,
        className: 'border-yellow-200 bg-yellow-50 text-yellow-700',
    },
    info: {
        icon: Info,
        className: 'border-blue-200 bg-blue-50 text-blue-700',
    },
};

export default function FeedbackComponent({ duration = 3000 }: FeedbackComponentProps) {
    const [feedback, setFeedback] = useState<FeedbackState | null>(null);
    const [show, setShow] = useState(false);

    const showFeedback = useCallback((type: FeedbackType, message: string) => {
        setFeedback({ type, message });
        setShow(true);
    }, []);

    const closeFeedback = useCallback(() => {
        setShow(false);
        setFeedback(null);
    }, []);

    useEffect(() => {
        const handleFeedback = (event: Event) => {
            const customEvent = event as CustomEvent<FeedbackState>;
            showFeedback(customEvent.detail.type, customEvent.detail.message);
        };

        window.addEventListener('app:feedback', handleFeedback);

        return () => {
            window.removeEventListener('app:feedback', handleFeedback);
        };
    }, [showFeedback]);

    useEffect(() => {
        if (!show) return;

        const timer = window.setTimeout(closeFeedback, duration);

        return () => window.clearTimeout(timer);
    }, [show, duration, closeFeedback]);

    if (!show || !feedback) return null;

    const feedbackStyle = feedbackStyles[feedback.type];
    const Icon = feedbackStyle.icon;

    return (
        <div className="animate-in slide-in-from-right-5 fixed top-5 right-5 z-[200] w-full max-w-sm duration-300">
            <div role="alert" className={cn('flex items-center gap-3 rounded-lg border p-4 shadow-lg', feedbackStyle.className)}>
                <Icon className="size-5 shrink-0" />

                <p className="flex-1 text-sm font-medium">{feedback.message}</p>

                <button
                    type="button"
                    onClick={closeFeedback}
                    className="shrink-0 rounded-md p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100"
                >
                    <X className="size-4" />
                </button>
            </div>
        </div>
    );
}
