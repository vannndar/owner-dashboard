import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

function memoryFallback(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const existing = memoryBuckets.get(key);

  if (!existing || now >= existing.resetAt) {
    memoryBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (existing.count >= limit) return false;
  existing.count += 1;
  return true;
}

function getWindowStartIso(windowMs: number): string {
  const now = Date.now();
  const windowStart = Math.floor(now / windowMs) * windowMs;
  return new Date(windowStart).toISOString();
}

export async function enforceRateLimit(key: string, limit: number, windowMs: number): Promise<boolean> {
  try {
    const supabase = createSupabaseAdminClient();
    const windowStart = getWindowStartIso(windowMs);

    const { data: existing, error: findError } = await supabase
      .from("sync_rate_limits")
      .select("count")
      .eq("key", key)
      .eq("window_start", windowStart)
      .maybeSingle();

    if (findError) return memoryFallback(key, limit, windowMs);

    if (!existing) {
      const { error: insertError } = await supabase.from("sync_rate_limits").insert({
        key,
        window_start: windowStart,
        count: 1,
      });
      if (insertError) return memoryFallback(key, limit, windowMs);
      return true;
    }

    if (existing.count >= limit) {
      return false;
    }

    const { error: updateError } = await supabase
      .from("sync_rate_limits")
      .update({ count: existing.count + 1 })
      .eq("key", key)
      .eq("window_start", windowStart);

    if (updateError) return memoryFallback(key, limit, windowMs);
    return true;
  } catch {
    return memoryFallback(key, limit, windowMs);
  }
}

