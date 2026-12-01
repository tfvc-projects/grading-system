import { Loader2 } from 'lucide-react';

type LoadingType = 'skeleton' | 'circle' | 'overlay';
type SkeletonType = 'default' | 'image' | 'table';

interface LoadingComponentProps {
    loading?: boolean;
    loadingType?: LoadingType;
    type?: SkeletonType;
    items?: number;
    columns?: number;
    actionCount?: number;
    loaderClass?: string;
    text?: string;
}

export default function LoadingComponent({
    loading = true,
    loadingType = 'circle',
    type = 'default',
    items = 3,
    columns = 5,
    actionCount = 1,
    loaderClass = '',
    text = 'Loading...',
}: LoadingComponentProps) {
    if (!loading) return null;

    if (loadingType === 'circle') {
        return (
            <div className={`flex min-h-[160px] flex-col items-center justify-center gap-3 ${loaderClass}`} role="status" aria-live="polite">
                <Loader2 className="text-primary size-8 animate-spin" />
                <span className="text-muted-foreground text-sm">{text}</span>
            </div>
        );
    }

    if (loadingType === 'overlay') {
        return (
            <div
                className={`bg-background/80 absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 rounded-lg backdrop-blur-[2px] ${loaderClass}`}
                role="status"
                aria-live="polite"
            >
                <Loader2 className="text-primary size-8 animate-spin" />
                <span className="text-muted-foreground text-sm">{text}</span>
            </div>
        );
    }

    if (type === 'table') {
        return (
            <div className={`w-full animate-pulse overflow-hidden rounded-lg border ${loaderClass}`} role="status" aria-label={text}>
                {/* Table Header */}
                <div className="bg-muted/40 grid gap-4 border-b px-4 py-4" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
                    {Array.from({ length: columns }).map((_, index) => (
                        <div key={index} className="bg-muted h-4 rounded" />
                    ))}
                </div>

                {/* Table Rows */}
                {Array.from({ length: items }).map((_, rowIndex) => (
                    <div
                        key={rowIndex}
                        className="grid items-center gap-4 border-b px-4 py-5 last:border-b-0"
                        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
                    >
                        {Array.from({ length: columns }).map((_, columnIndex) => (
                            <div key={columnIndex}>
                                {columnIndex === 0 ? (
                                    <div className="flex items-center justify-center gap-3">
                                        {Array.from({ length: actionCount }).map((_, index) => (
                                            <div key={index} className="bg-muted size-7 shrink-0 rounded-md" />
                                        ))}
                                    </div>
                                ) : (
                                    <div className={`bg-muted h-4 rounded ${columnIndex === 1 ? 'w-3/4' : 'w-full'}`} />
                                )}
                            </div>
                        ))}
                    </div>
                ))}
                <span className="sr-only">{text}</span>
            </div>
        );
    }

    return (
        <div className={`animate-pulse space-y-4 ${loaderClass}`} role="status" aria-label={text}>
            {Array.from({ length: items }).map((_, index) => (
                <div key={index}>
                    {type === 'image' ? (
                        <div className="flex items-center gap-4">
                            <div className="bg-muted size-12 shrink-0 rounded-md" />
                            <div className="flex-1 space-y-2">
                                <div className="bg-muted h-4 w-1/2 rounded" />
                                <div className="bg-muted h-3 w-1/3 rounded" />
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <div className="bg-muted h-4 w-1/3 rounded" />
                            <div className="bg-muted h-4 w-full rounded" />
                            <div className="bg-muted h-4 w-2/3 rounded" />
                        </div>
                    )}
                </div>
            ))}
            <span className="sr-only">{text}</span>
        </div>
    );
}
