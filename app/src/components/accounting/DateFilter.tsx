"use client";

import { useMemo } from "react";
import { Calendar } from "lucide-react";

export interface DateFilterState {
  mode: "all" | "day" | "range" | "week" | "month" | "year";
  from?: string;
  to?: string;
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
  const to = new Date(year, month + 1, 0);
  return { from: toYMD(from), to: toYMD(to) };
}

function getYearRange(year: number): { from: string; to: string } {
  return { from: `${year}-01-01`, to: `${year}-12-31` };
}

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const controlClass =
  "rounded-lg border border-[var(--border)] bg-[var(--interactive-default)] px-2.5 py-1.5 text-xs text-[var(--text-strong)] focus:border-[var(--brand)] focus:outline-none";

export function DateFilter({ value, onChange }: Props) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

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
        onChange({ mode: "range", from: toYMD(now), to: toYMD(now) });
        break;
      case "week":
        onChange({ mode: "week", ...getWeekRange(now) });
        break;
      case "month":
        onChange({ mode: "month", ...getMonthRange(currentYear, currentMonth) });
        break;
      case "year":
        onChange({ mode: "year", ...getYearRange(currentYear) });
        break;
    }
  };

  const activeLabel = useMemo(() => {
    if (value.mode === "all") return null;
    if (value.mode === "day" && value.from) {
      return new Date(value.from + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    }
    if ((value.mode === "range" || value.mode === "week") && value.from && value.to) {
      const f = new Date(value.from + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short" });
      const t = new Date(value.to + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
      return `${f} - ${t}`;
    }
    if (value.mode === "month" && value.from) {
      const d = new Date(value.from + "T00:00:00");
      return `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
    }
    if (value.mode === "year" && value.from) return value.from.split("-")[0];
    return null;
  }, [value]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
        <Calendar className="h-3.5 w-3.5" />
        <span className="text-xs font-medium">Periode:</span>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange({ mode: "day", from: toYMD(now) })}
          className="rounded-md border border-[var(--border)] bg-[var(--interactive-default)] px-2 py-1 text-[10px] text-[var(--text-muted)] transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-strong)]"
        >
          Hari Ini
        </button>
        <button
          type="button"
          onClick={() => onChange({ mode: "month", ...getMonthRange(currentYear, currentMonth) })}
          className="rounded-md border border-[var(--border)] bg-[var(--interactive-default)] px-2 py-1 text-[10px] text-[var(--text-muted)] transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-strong)]"
        >
          Bulan Ini
        </button>
        <button
          type="button"
          onClick={() => onChange({ mode: "year", ...getYearRange(currentYear) })}
          className="rounded-md border border-[var(--border)] bg-[var(--interactive-default)] px-2 py-1 text-[10px] text-[var(--text-muted)] transition-colors hover:bg-[var(--interactive-hover)] hover:text-[var(--text-strong)]"
        >
          Tahun Ini
        </button>
      </div>

      <select value={value.mode} onChange={(e) => handleModeChange(e.target.value as DateFilterState["mode"])} className={controlClass}>
        {Object.entries(MODE_LABELS).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>

      {value.mode === "day" ? (
        <input type="date" value={value.from ?? ""} onChange={(e) => onChange({ mode: "day", from: e.target.value })} className={controlClass} />
      ) : null}

      {value.mode === "range" ? (
        <div className="flex items-center gap-1.5">
          <input type="date" value={value.from ?? ""} onChange={(e) => onChange({ ...value, from: e.target.value })} className={controlClass} />
          <span className="text-xs text-[var(--text-soft)]">-</span>
          <input type="date" value={value.to ?? ""} onChange={(e) => onChange({ ...value, to: e.target.value })} className={controlClass} />
        </div>
      ) : null}

      {value.mode === "month" ? (
        <div className="flex items-center gap-1.5">
          <select
            value={value.from ? new Date(value.from + "T00:00:00").getMonth() : currentMonth}
            onChange={(e) => {
              const m = parseInt(e.target.value);
              const y = value.from ? new Date(value.from + "T00:00:00").getFullYear() : currentYear;
              onChange({ mode: "month", ...getMonthRange(y, m) });
            }}
            className={controlClass}
          >
            {MONTH_NAMES.map((name, i) => (
              <option key={i} value={i}>
                {name}
              </option>
            ))}
          </select>
          <select
            value={value.from ? new Date(value.from + "T00:00:00").getFullYear() : currentYear}
            onChange={(e) => {
              const y = parseInt(e.target.value);
              const m = value.from ? new Date(value.from + "T00:00:00").getMonth() : currentMonth;
              onChange({ mode: "month", ...getMonthRange(y, m) });
            }}
            className={controlClass}
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {value.mode === "year" ? (
        <select
          value={value.from ? parseInt(value.from.split("-")[0]) : currentYear}
          onChange={(e) => onChange({ mode: "year", ...getYearRange(parseInt(e.target.value)) })}
          className={controlClass}
        >
          {yearOptions.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      ) : null}

      {activeLabel ? (
        <span className="rounded-full border border-[var(--border)] bg-[var(--interactive-active)] px-2 py-0.5 text-xs font-medium text-[var(--brand-strong)]">
          {activeLabel}
        </span>
      ) : null}
    </div>
  );
}
