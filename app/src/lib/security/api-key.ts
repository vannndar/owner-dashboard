import { createHash, randomBytes } from "crypto";
import { getSupabaseEnv } from "@/lib/supabase/env";

export function generateApiKey() {
  return `br_${randomBytes(24).toString("hex")}`;
}

export function hashApiKey(rawApiKey: string) {
  const { syncApiKeyPepper } = getSupabaseEnv();
  return createHash("sha256").update(`${syncApiKeyPepper}:${rawApiKey}`).digest("hex");
}

export function apiKeyLast4(rawApiKey: string) {
  return rawApiKey.slice(-4);
}

