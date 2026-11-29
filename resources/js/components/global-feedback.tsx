import FeedbackComponent, { type FeedbackType } from '@/components/feedback-component';
import { usePage } from '@inertiajs/react';
import { useCallback, useEffect, useState } from 'react';

interface FeedbackEvent {
    type: FeedbackType;
    message: string;
}

interface CustomPageProps extends Record<string, unknown> {
    flash: {
        success?: string | null;
        error?: string | null;
        warning?: string | null;
        info?: string | null;
    };
}

export default function GlobalFeedback() {
    const { flash } = usePage<CustomPageProps>().props;

    const [feedback, setFeedback] = useState<FeedbackEvent | null>(null);
    const [show, setShow] = useState(false);

    // Handle Axios feedback events
    const handleFeedback = useCallback((event: Event) => {
        const customEvent = event as CustomEvent<FeedbackEvent>;

        setFeedback(customEvent.detail);
        setShow(true);
    }, []);

    // Close notification
    const handleClose = useCallback(() => {
        setShow(false);
    }, []);

    // Listen for global Axios events
    useEffect(() => {
        window.addEventListener('app:feedback', handleFeedback);

        return () => {
            window.removeEventListener('app:feedback', handleFeedback);
        };
    }, [handleFeedback]);

    // Listen for Laravel flash messages
    useEffect(() => {
        const type = (['success', 'error', 'warning', 'info'] as const).find((key) => flash?.[key]);

        if (!type) return;

        setFeedback({
            type,
            message: flash[type]!,
        });

        setShow(true);
    }, [flash]);

    if (!feedback) return null;

    return <FeedbackComponent type={feedback.type} message={feedback.message} show={show} onClose={handleClose} duration={3000} />;
}
