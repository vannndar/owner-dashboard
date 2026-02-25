import { createHash } from "crypto";
import fs from "fs";
import path from "path";
import Database from "better-sqlite3";
import { createClient } from "@supabase/supabase-js";

function loadLocalEnv() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;

    const key = trimmed.slice(0, eqIdx);
    const rawValue = trimmed.slice(eqIdx + 1);
    const value = rawValue.replace(/^['\"]|['\"]$/g, "");

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env: ${name}`);
  return value;
}

function hashApiKey(rawApiKey, pepper) {
  return createHash("sha256").update(`${pepper}:${rawApiKey}`).digest("hex");
}

function toDate(value) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") return new Date(value);
  if (typeof value === "string" && /^\d+$/.test(value)) return new Date(Number(value));
  return new Date(String(value));
}

function toIsoDate(value) {
  const date = toDate(value);
  if (!date || Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function toIsoTimestamp(value) {
  const date = toDate(value);
  if (!date || Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

async function findAuthUserByEmail(adminClient, email) {
  let page = 1;
  while (page <= 20) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`Failed listing auth users: ${error.message}`);

    const found = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (found) return found;

    if (data.users.length < 1000) break;
    page += 1;
  }

  return null;
}

async function main() {
  loadLocalEnv();

  const sqlitePath = process.env.SQLITE_PATH ?? "./prisma/dev.db";
  const supabaseUrl = required("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = required("SUPABASE_SERVICE_ROLE_KEY");
  const pepper = process.env.SYNC_API_KEY_PEPPER ?? "";

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const sqlite = new Database(sqlitePath, { readonly: true });

  const users = sqlite.prepare("select id, name, email from User").all();
  const businesses = sqlite.prepare("select id, ownerId, name, type, logo, isActive from Business").all();
  const branches = sqlite.prepare("select id, businessId, name, address, apiKey, isActive from Branch").all();
  const accounts = sqlite.prepare("select id, branchId, code, name, type, normalBalance, isActive from Account").all();
  const journalEntries = sqlite.prepare("select id, branchId, date, referenceNo, entryType, description, syncedAt from JournalEntry").all();
  const journalLines = sqlite.prepare("select id, entryId, accountCode, accountName, ref, debit, credit from JournalLine").all();

  const userMap = new Map();
  const businessMap = new Map();
  const branchMap = new Map();
  const entryMap = new Map();

  for (const user of users) {
    const email = String(user.email);
    const fullName = String(user.name ?? "Owner");

    let authUser = await findAuthUserByEmail(supabase, email);

    if (!authUser) {
      const { data, error } = await supabase.auth.admin.createUser({
        email,
        password: `Tmp-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        email_confirm: true,
        user_metadata: { full_name: fullName, forced_password_reset: true },
      });
      if (error || !data.user) {
        throw new Error(`Failed creating auth user ${email}: ${error?.message}`);
      }
      authUser = data.user;
      console.log(`Created auth user: ${email}`);
    } else {
      const { error } = await supabase.auth.admin.updateUserById(authUser.id, {
        user_metadata: { ...authUser.user_metadata, full_name: fullName },
        email_confirm: true,
      });
      if (error) {
        throw new Error(`Failed updating auth user ${email}: ${error.message}`);
      }
      console.log(`Reused auth user: ${email}`);
    }

    userMap.set(String(user.id), authUser.id);
  }

  for (const business of businesses) {
    const ownerId = userMap.get(String(business.ownerId));
    if (!ownerId) throw new Error(`Missing owner mapping for business ${business.id}`);

    const { data: existingBusinesses, error: findError } = await supabase
      .from("businesses")
      .select("id")
      .eq("owner_id", ownerId)
      .eq("name", String(business.name))
      .limit(1);

    if (findError) throw new Error(`Failed finding business ${business.id}: ${findError.message}`);

    let businessId;
    if (existingBusinesses && existingBusinesses.length > 0) {
      businessId = existingBusinesses[0].id;
      const { error: updateError } = await supabase
        .from("businesses")
        .update({
          type: String(business.type),
          logo: business.logo ? String(business.logo) : null,
          is_active: Boolean(business.isActive),
        })
        .eq("id", businessId);

      if (updateError) throw new Error(`Failed updating business ${business.id}: ${updateError.message}`);
      console.log(`Reused business: ${business.name}`);
    } else {
      const { data: inserted, error: insertError } = await supabase
        .from("businesses")
        .insert({
          owner_id: ownerId,
          name: String(business.name),
          type: String(business.type),
          logo: business.logo ? String(business.logo) : null,
          is_active: Boolean(business.isActive),
        })
        .select("id")
        .single();

      if (insertError || !inserted) throw new Error(`Failed inserting business ${business.id}: ${insertError?.message}`);
      businessId = inserted.id;
      console.log(`Created business: ${business.name}`);
    }

    businessMap.set(String(business.id), businessId);
  }

  for (const branch of branches) {
    const businessId = businessMap.get(String(branch.businessId));
    if (!businessId) throw new Error(`Missing business mapping for branch ${branch.id}`);

    const rawApiKey = String(branch.apiKey);
    const apiKeyHash = hashApiKey(rawApiKey, pepper);

    const { data: existingBranches, error: findError } = await supabase
      .from("branches")
      .select("id")
      .eq("business_id", businessId)
      .eq("name", String(branch.name))
      .limit(1);

    if (findError) throw new Error(`Failed finding branch ${branch.id}: ${findError.message}`);

    let branchId;
    if (existingBranches && existingBranches.length > 0) {
      branchId = existingBranches[0].id;
      const { error: updateError } = await supabase
        .from("branches")
        .update({
          address: branch.address ? String(branch.address) : null,
          api_key_hash: apiKeyHash,
          api_key_last4: rawApiKey.slice(-4),
          is_active: Boolean(branch.isActive),
        })
        .eq("id", branchId);

      if (updateError) throw new Error(`Failed updating branch ${branch.id}: ${updateError.message}`);
      console.log(`Reused branch: ${branch.name}`);
    } else {
      const { data: inserted, error: insertError } = await supabase
        .from("branches")
        .insert({
          business_id: businessId,
          name: String(branch.name),
          address: branch.address ? String(branch.address) : null,
          api_key_hash: apiKeyHash,
          api_key_last4: rawApiKey.slice(-4),
          is_active: Boolean(branch.isActive),
        })
        .select("id")
        .single();

      if (insertError || !inserted) throw new Error(`Failed inserting branch ${branch.id}: ${insertError?.message}`);
      branchId = inserted.id;
      console.log(`Created branch: ${branch.name}`);
    }

    branchMap.set(String(branch.id), branchId);
  }

  for (const account of accounts) {
    const branchId = branchMap.get(String(account.branchId));
    if (!branchId) throw new Error(`Missing branch mapping for account ${account.id}`);

    const { error } = await supabase.from("accounts").upsert(
      {
        branch_id: branchId,
        code: String(account.code),
        name: String(account.name),
        type: String(account.type),
        normal_balance: String(account.normalBalance),
        is_active: Boolean(account.isActive),
      },
      { onConflict: "branch_id,code" }
    );

    if (error) throw new Error(`Failed upserting account ${account.id}: ${error.message}`);
  }

  for (const entry of journalEntries) {
    const branchId = branchMap.get(String(entry.branchId));
    if (!branchId) throw new Error(`Missing branch mapping for entry ${entry.id}`);

    const isoDate = toIsoDate(entry.date);
    if (!isoDate) throw new Error(`Invalid entry date for ${entry.id}: ${String(entry.date)}`);
    const syncedAt = toIsoTimestamp(entry.syncedAt) ?? new Date().toISOString();

    const { data: upserted, error } = await supabase
      .from("journal_entries")
      .upsert(
        {
          branch_id: branchId,
          entry_date: isoDate,
          reference_no: String(entry.referenceNo),
          entry_type: String(entry.entryType),
          description: entry.description ? String(entry.description) : null,
          synced_at: syncedAt,
        },
        { onConflict: "branch_id,reference_no,entry_date" }
      )
      .select("id")
      .single();

    if (error || !upserted) throw new Error(`Failed upserting entry ${entry.id}: ${error?.message}`);
    entryMap.set(String(entry.id), upserted.id);
  }

  for (const entryId of entryMap.values()) {
    const { error } = await supabase.from("journal_lines").delete().eq("entry_id", entryId);
    if (error) throw new Error(`Failed clearing journal lines for entry ${entryId}: ${error.message}`);
  }

  for (const line of journalLines) {
    const debit = Number(Number(line.debit ?? 0).toFixed(2));
    const credit = Number(Number(line.credit ?? 0).toFixed(2));
    const entryId = entryMap.get(String(line.entryId));

    if (!entryId) throw new Error(`Missing entry mapping for line ${line.id}`);

    const { error } = await supabase.from("journal_lines").insert({
      entry_id: entryId,
      account_code: String(line.accountCode),
      account_name: String(line.accountName),
      ref: line.ref ? String(line.ref) : null,
      debit,
      credit,
    });

    if (error) throw new Error(`Failed inserting line ${line.id}: ${error.message}`);
  }

  const mappedBranchIds = [...new Set([...branchMap.values()])];
  if (mappedBranchIds.length > 0) {
    const { error: cleanupError } = await supabase
      .from("daily_branch_metrics")
      .delete()
      .in("branch_id", mappedBranchIds);
    if (cleanupError) {
      throw new Error(`Failed cleaning daily metrics: ${cleanupError.message}`);
    }
  }

  const accountTypeByBranchCode = new Map();
  for (const account of accounts) {
    const mappedBranchId = branchMap.get(String(account.branchId));
    if (!mappedBranchId) continue;
    accountTypeByBranchCode.set(`${mappedBranchId}:${String(account.code)}`, String(account.type));
  }

  const entryMetaByOldId = new Map();
  for (const entry of journalEntries) {
    const mappedBranchId = branchMap.get(String(entry.branchId));
    if (!mappedBranchId) continue;
    entryMetaByOldId.set(String(entry.id), {
      branchId: mappedBranchId,
      date: toIsoDate(entry.date),
      entryType: String(entry.entryType),
      referenceNo: String(entry.referenceNo),
    });
  }

  const totalsByBranchDate = new Map();
  const entrySetByBranchDate = new Map();

  for (const line of journalLines) {
    const entryMeta = entryMetaByOldId.get(String(line.entryId));
    if (!entryMeta || !entryMeta.date) continue;
    if (entryMeta.entryType !== "UMUM" && entryMeta.entryType !== "PENYESUAIAN") continue;

    const accountType = accountTypeByBranchCode.get(`${entryMeta.branchId}:${String(line.accountCode)}`);
    if (!accountType) continue;

    const key = `${entryMeta.branchId}:${entryMeta.date}`;
    const current = totalsByBranchDate.get(key) ?? { revenue: 0, expense: 0 };
    const debit = Number(line.debit ?? 0);
    const credit = Number(line.credit ?? 0);

    if (accountType === "PENDAPATAN") {
      current.revenue += credit - debit;
    } else if (accountType === "BEBAN") {
      current.expense += debit - credit;
    }

    totalsByBranchDate.set(key, current);
    const entrySet = entrySetByBranchDate.get(key) ?? new Set();
    entrySet.add(entryMeta.referenceNo);
    entrySetByBranchDate.set(key, entrySet);
  }

  const metricPayload = [];
  for (const [key, total] of totalsByBranchDate.entries()) {
    const [branchId, metricDate] = key.split(":");
    metricPayload.push({
      branch_id: branchId,
      metric_date: metricDate,
      revenue: Number(total.revenue.toFixed(2)),
      expense: Number(total.expense.toFixed(2)),
      net_income: Number((total.revenue - total.expense).toFixed(2)),
      entries_count: entrySetByBranchDate.get(key)?.size ?? 0,
    });
  }

  if (metricPayload.length > 0) {
    const { error: metricsError } = await supabase
      .from("daily_branch_metrics")
      .upsert(metricPayload, { onConflict: "branch_id,metric_date" });

    if (metricsError) {
      throw new Error(`Failed upserting daily metrics: ${metricsError.message}`);
    }
  }

  sqlite.close();
  console.log(
    `Migration complete. users=${users.length}, businesses=${businesses.length}, branches=${branches.length}, accounts=${accounts.length}, entries=${journalEntries.length}, lines=${journalLines.length}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
