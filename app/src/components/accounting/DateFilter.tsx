"use client";

import { useState, useMemo } from "react";
import { Calendar, ChevronDown } from "lucide-react";

export interface DateFilterState {
    mode: "all" | "day" | "range" | "week" | "month" | "year";
    from?: string; // ISO date string (YYYY-MM-DD)
    to?: string;   // ISO date string (YYYY-MM-DD)
}

interface Props {
    value: DateFilterState;
    onChange: (state: DateFilterState) => void;
}

const MODE_LABELS: Record<DateFilterState["mode"], string> = {
    all: "Semua Waktu",
    day: "Hari Tertentu",
    range: "Rentang Tanggal",
    week: "Minggu Ini",
    month: "Bulan",
    year: "Tahun",
};

/** Format Date to YYYY-MM-DD without UTC conversion */
function toYMD(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function getWeekRange(date: Date): { from: string; to: string } {
    const d = new Date(date);
    const day = d.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(d);
    monday.setDate(d.getDate() + diffToMonday);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    return { from: toYMD(monday), to: toYMD(sunday) };
}

function getMonthRange(year: number, month: number): { from: string; to: string } {
    const from = new Date(year, month, 1);
    const to = new Date(year, month + 1, 0); // Last day of month
    return { from: toYMD(from), to: toYMD(to) };
}

function getYearRange(year: number): { from: string; to: string } {
    return {
        from: `${year}-01-01`,
        to: `${year}-12-31`,
    };
}

const MONTH_NAMES = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

export function DateFilter({ value, onChange }: Props) {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    // Generate year options (current year ± 5)
    const yearOptions = useMemo(() => {
        const years: number[] = [];
        for (let y = currentYear - 5; y <= currentYear + 1; y++) years.push(y);
        return years;
    }, [currentYear]);

    const handleModeChange = (mode: DateFilterState["mode"]) => {
        switch (mode) {
            case "all":
                onChange({ mode: "all" });
                break;
            case "day":
                onChange({ mode: "day", from: toYMD(now) });
                break;
            case "range":
                onChange({
                    mode: "range",
                    from: toYMD(now),
                    to: toYMD(now),
                });
                break;
            case "week": {
                const week = getWeekRange(now);
                onChange({ mode: "week", ...week });
                break;
            }
            case "month": {
                const month = getMonthRange(currentYear, currentMonth);
                onChange({ mode: "month", ...month });
                break;
            }
            case "year": {
                const year = getYearRange(currentYear);
                onChange({ mode: "year", ...year });
                break;
            }
        }
    };

    // Display label for active filter
    const activeLabel = useMemo(() => {
        if (value.mode === "all") return null;
        if (value.mode === "day" && value.from) {
            return new Date(value.from + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
        }
        if (value.mode === "range" && value.from && value.to) {
            const f = new Date(value.from + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" });
            const t = new Date(value.to + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
            return `${f} — ${t}`;
        }
        if (value.mode === "week" && value.from && value.to) {
            const f = new Date(value.from + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" });
            const t = new Date(value.to + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
            return `${f} — ${t}`;
        }
        if (value.mode === "month" && value.from) {
            const d = new Date(value.from + "T00:00:00");
            return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
        }
        if (value.mode === "year" && value.from) {
            return value.from.split("-")[0];
        }
        return null;
    }, [value]);

    return (
        <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-500">
                <Calendar className="w-3.5 h-3.5" />
                <span className="text-xs font-medium">Periode:</span>
            </div>

            {/* Mode selector */}
            <select
                value={value.mode}
                onChange={(e) => handleModeChange(e.target.value as DateFilterState["mode"])}
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-1 focus:ring-indigo-500/50 cursor-pointer"
            >
                {Object.entries(MODE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                ))}
            </select>

            {/* Day picker */}
            {value.mode === "day" && (
                <input
                    type="date"
                    value={value.from ?? ""}
                    onChange={(e) => onChange({ mode: "day", from: e.target.value })}
                    className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-1 focus:ring-indigo-500/50"
                />
            )}

            {/* Range picker */}
            {value.mode === "range" && (
                <div className="flex items-center gap-1.5">
                    <input
                        type="date"
                        value={value.from ?? ""}
                        onChange={(e) => onChange({ ...value, from: e.target.value })}
                        className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-1 focus:ring-indigo-500/50"
                    />
                    <span className="text-xs text-slate-400">—</span>
                    <input
                        type="date"
                        value={value.to ?? ""}
                        onChange={(e) => onChange({ ...value, to: e.target.value })}
                        className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-1 focus:ring-indigo-500/50"
                    />
                </div>
            )}

            {/* Month picker */}
            {value.mode === "month" && (
                <div className="flex items-center gap-1.5">
                    <select
                        value={value.from ? new Date(value.from + "T00:00:00").getMonth() : currentMonth}
                        onChange={(e) => {
                            const m = parseInt(e.target.value);
                            const y = value.from ? new Date(value.from + "T00:00:00").getFullYear() : currentYear;
                            onChange({ mode: "month", ...getMonthRange(y, m) });
                        }}
                        className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-1 focus:ring-indigo-500/50 cursor-pointer"
                    >
                        {MONTH_NAMES.map((name, i) => (
                            <option key={i} value={i}>{name}</option>
                        ))}
                    </select>
                    <select
                        value={value.from ? new Date(value.from + "T00:00:00").getFullYear() : currentYear}
                        onChange={(e) => {
                            const y = parseInt(e.target.value);
                            const m = value.from ? new Date(value.from + "T00:00:00").getMonth() : currentMonth;
                            onChange({ mode: "month", ...getMonthRange(y, m) });
                        }}
                        className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-1 focus:ring-indigo-500/50 cursor-pointer"
                    >
                        {yearOptions.map((y) => (
                            <option key={y} value={y}>{y}</option>
                        ))}
                    </select>
                </div>
            )}

            {/* Year picker */}
            {value.mode === "year" && (
                <select
                    value={value.from ? parseInt(value.from.split("-")[0]) : currentYear}
                    onChange={(e) => {
                        const y = parseInt(e.target.value);
                        onChange({ mode: "year", ...getYearRange(y) });
                    }}
                    className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500 dark:focus:border-indigo-400 focus:ring-1 focus:ring-indigo-500/50 cursor-pointer"
                >
                    {yearOptions.map((y) => (
                        <option key={y} value={y}>{y}</option>
                    ))}
                </select>
            )}

            {/* Active filter label */}
            {activeLabel && (
                <span className="text-xs text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-full font-medium">
                    {activeLabel}
                </span>
            )}
        </div>
    );
}
