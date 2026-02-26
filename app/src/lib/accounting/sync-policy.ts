import type { Enums } from "@/lib/supabase/types";

export function isManualSyncConflict(source: Enums<"entry_source"> | null | undefined): boolean {
  return source === "MANUAL";
}
