import ButtonComponent from '@/components/button-component';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

export interface TableColumn<T> {
    key: string;
    label: string;
    render?: (row: T) => ReactNode;
    className?: string;
    headerClassName?: string;
}

interface TableComponentProps<T> {
    columns: TableColumn<T>[];
    data: T[];
    getRowKey: (row: T) => string | number;
    loading?: boolean;
    emptyMessage?: string;
    className?: string;
    pagination?: {
        enabled?: boolean;
        currentPage: number;
        totalPages: number;
        totalRecords: number;
        pageSize: number;
        onPageChange: (page: number) => void;
        onPageSizeChange?: (size: number) => void;
    };
}

export default function TableComponent<T>({
    columns,
    data,
    getRowKey,
    loading = false,
    emptyMessage = 'No records found.',
    className,
    pagination,
}: TableComponentProps<T>) {
    const showPagination = pagination?.enabled ?? false;

    const startRecord = pagination && data.length > 0 ? (pagination.currentPage - 1) * pagination.pageSize + 1 : 0;

    const endRecord = pagination ? Math.min(pagination.currentPage * pagination.pageSize, pagination.totalRecords) : data.length;

    return (
        <div className={cn('flex min-h-[calc(100vh-250px)] w-full flex-col', className)}>
            {/* Table */}
            <div className="w-full overflow-hidden rounded-xl border">
                <div className="w-full flex-1 overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-muted/50 border-b">
                            <tr>
                                {columns.map((column) => (
                                    <th
                                        key={column.key}
                                        className={cn('px-4 py-3 text-left font-semibold whitespace-nowrap', column.headerClassName)}
                                    >
                                        {column.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={columns.length} className="text-muted-foreground px-4 py-10 text-center">
                                        Loading...
                                    </td>
                                </tr>
                            ) : data.length === 0 ? (
                                <tr>
                                    <td colSpan={columns.length} className="text-muted-foreground px-4 py-10 text-center">
                                        {emptyMessage}
                                    </td>
                                </tr>
                            ) : (
                                data.map((row) => (
                                    <tr key={getRowKey(row)} className="hover:bg-muted/30 border-b transition-colors last:border-b-0">
                                        {columns.map((column) => (
                                            <td key={column.key} className={cn('px-4 py-3 align-middle', column.className)}>
                                                {column.render ? column.render(row) : (row as Record<string, ReactNode>)[column.key]}
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Pagination - Outside Table Border */}
            {showPagination && pagination && (
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <p className="text-muted-foreground text-sm">
                        Showing {startRecord} to {endRecord} of {pagination.totalRecords} records
                    </p>

                    <div className="flex items-center gap-2">
                        <ButtonComponent
                            text="Previous"
                            buttonType="outline"
                            customClass="rounded-md border px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50 disabled:pointer-events-auto hover:bg-muted disabled:hover:bg-muted"
                            disabled={pagination.currentPage <= 1}
                            onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
                        />

                        <span className="text-sm">
                            Page {pagination.currentPage} of {Math.max(pagination.totalPages, 1)}
                        </span>

                        <ButtonComponent
                            text="Next"
                            buttonType="outline"
                            customClass="rounded-md border px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50 disabled:pointer-events-auto hover:bg-muted disabled:hover:bg-muted"
                            disabled={pagination.currentPage >= pagination.totalPages}
                            onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
