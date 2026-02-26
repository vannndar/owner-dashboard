"use client";

import { useState } from "react";
import { JournalTable } from "@/components/accounting/JournalTable";
import type { DateFilterState } from "@/components/accounting/DateFilter";
import type { BranchJournalEntry } from "@/lib/accounting/branch-workspace";

interface JournalEntriesPanelProps {
  branchName: string;
  entries: BranchJournalEntry[];
}

export function JournalEntriesPanel({ branchName, entries }: JournalEntriesPanelProps) {
  const [dateFilter, setDateFilter] = useState<DateFilterState>({ mode: "all" });

  return (
    <JournalTable
      entries={entries}
      branchName={branchName}
      dateFilter={dateFilter}
      onDateFilterChange={setDateFilter}
      density="compact"
    />
  );
}
