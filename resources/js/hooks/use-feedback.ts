import type { FeedbackType } from '@/components/feedback-component';
import { useCallback, useState } from 'react';

interface FeedbackState {
    type: FeedbackType;
    message: string;
}

export function useFeedback() {
    const [feedback, setFeedback] = useState<FeedbackState | null>(null);

    const showFeedback = useCallback((type: FeedbackType, message: string) => {
        setFeedback({ type, message });
    }, []);

    const closeFeedback = useCallback(() => {
        setFeedback(null);
    }, []);

    return {
        feedback,
        showFeedback,
        closeFeedback,
    };
}
