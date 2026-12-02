import React from 'react';
import './PaginationControls.css';

export default function PaginationControls({
    ariaLabel,
    currentPage,
    totalPages,
    label,
    dataCyPrefix,
    onPageChange,
}: {
    ariaLabel: string;
    currentPage: number;
    totalPages: number;
    label: string;
    dataCyPrefix: string;
    onPageChange: (page: number) => void;
}): React.ReactElement {
    return (
        <nav className="pagination-controls" aria-label={ariaLabel} data-cy={`${dataCyPrefix}-pagination`}>
            <button type="button" data-cy={`${dataCyPrefix}-previous`} disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)}>
                Previous
            </button>
            <span aria-live="polite" aria-atomic="true">
                {label}
            </span>
            <button type="button" data-cy={`${dataCyPrefix}-next`} disabled={currentPage >= totalPages} onClick={() => onPageChange(currentPage + 1)}>
                Next
            </button>
        </nav>
    );
}
