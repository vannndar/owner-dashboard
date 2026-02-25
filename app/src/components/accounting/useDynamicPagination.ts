"use client";

import { useState, useRef, useEffect, useMemo, type Dispatch, type SetStateAction } from "react";

interface UseDynamicPaginationOptions {
    /** Fixed page size — used when dynamic is false or not set */
    pageSize?: number;
    /**
     * Enable dynamic row calculation via ResizeObserver.
     * When true, rowHeight is required.
     */
    dynamic?: boolean;
    /** Height of one data row in pixels (required when dynamic=true) */
    rowHeight?: number;
    /** Height of the thead in pixels */
    headerHeight?: number;
    /** Extra pixels to subtract (footer row, padding, etc.) */
    buffer?: number;
    /** Minimum rows to show */
    minRows?: number;
}

export function useDynamicPagination<T>(
    data: T[],
    options: UseDynamicPaginationOptions = {}
) {
    const {
        pageSize: fixedPageSize = 15,
        dynamic = false,
        rowHeight = 40,
        headerHeight = 40,
        buffer = 0,
        minRows = 1,
    } = options;

    const containerRef = useRef<HTMLDivElement>(null);
    const [dynamicPageSize, setDynamicPageSize] = useState<number | null>(null);
    const [requestedPage, setRequestedPage] = useState(1);

    // The effective page size — dynamic calculation or fixed fallback
    const pageSize = dynamic && dynamicPageSize !== null ? dynamicPageSize : fixedPageSize;

    // ResizeObserver for dynamic mode
    useEffect(() => {
        if (!dynamic) return;
        const el = containerRef.current;
        if (!el) return;

        const calculate = () => {
            const h = el.clientHeight;
            const available = h - headerHeight - buffer;
            const rows = Math.max(minRows, Math.floor(available / rowHeight));
            setDynamicPageSize(rows);
        };

        // Initial calculation
        calculate();

        const observer = new ResizeObserver(() => calculate());
        observer.observe(el);
        return () => observer.disconnect();
    }, [dynamic, rowHeight, headerHeight, buffer, minRows]);

    const totalPages = Math.max(1, Math.ceil(data.length / pageSize));
    const page = Math.min(requestedPage, totalPages);

    const setPage: Dispatch<SetStateAction<number>> = (updater) => {
        setRequestedPage((prev) => {
            const next = typeof updater === "function" ? updater(prev) : updater;
            return Math.max(1, Math.min(totalPages, next));
        });
    };

    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    const pagedData = useMemo(() => data.slice(start, end), [data, start, end]);

    return {
        containerRef,
        pageSize,
        page,
        setPage,
        totalPages,
        start,
        end,
        pagedData,
    };
}
