import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/types";

interface AuditPayload {
  actorUserId?: string | null;
  branchId?: string | null;
  eventType: string;
  payload?: Json;
}

export async function logAuditEvent({
  actorUserId = null,
  branchId = null,
  eventType,
  payload = {},
}: AuditPayload): Promise<void> {
  try {
    const supabase = createSupabaseAdminClient();
    await supabase.from("audit_logs").insert({
      actor_user_id: actorUserId,
      branch_id: branchId,
      event_type: eventType,
      payload,
    });
  } catch {
    // Non-blocking audit log.
  }
}

