import { createHash, randomUUID } from "crypto";
import Database from "better-sqlite3";
import { createClient } from "@supabase/supabase-js";

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env: ${name}`);
  return value;
}

function hashApiKey(rawApiKey, pepper) {
  return createHash("sha256").update(`${pepper}:${rawApiKey}`).digest("hex");
}

async function main() {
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
    const tempPassword = `Tmp!${randomUUID()}`;

    const { data: authUser, error: createUserError } = await supabase.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: { full_name: fullName, forced_password_reset: true },
    });

    if (createUserError || !authUser.user) {
      throw new Error(`Failed creating auth user ${email}: ${createUserError?.message}`);
    }

    userMap.set(String(user.id), authUser.user.id);
  }

  for (const business of businesses) {
    const id = randomUUID();
    businessMap.set(String(business.id), id);

    const { error } = await supabase.from("businesses").insert({
      id,
      owner_id: userMap.get(String(business.ownerId)),
      name: String(business.name),
      type: String(business.type),
      logo: business.logo ? String(business.logo) : null,
      is_active: Boolean(business.isActive),
    });

    if (error) throw new Error(`Failed business ${business.id}: ${error.message}`);
  }

  for (const branch of branches) {
    const id = randomUUID();
    branchMap.set(String(branch.id), id);

    const rawApiKey = String(branch.apiKey);

    const { error } = await supabase.from("branches").insert({
      id,
      business_id: businessMap.get(String(branch.businessId)),
      name: String(branch.name),
      address: branch.address ? String(branch.address) : null,
      api_key_hash: hashApiKey(rawApiKey, pepper),
      api_key_last4: rawApiKey.slice(-4),
      is_active: Boolean(branch.isActive),
    });

    if (error) throw new Error(`Failed branch ${branch.id}: ${error.message}`);
  }

  for (const account of accounts) {
    const { error } = await supabase.from("accounts").insert({
      branch_id: branchMap.get(String(account.branchId)),
      code: String(account.code),
      name: String(account.name),
      type: String(account.type),
      normal_balance: String(account.normalBalance),
      is_active: Boolean(account.isActive),
    });

    if (error) throw new Error(`Failed account ${account.id}: ${error.message}`);
  }

  for (const entry of journalEntries) {
    const id = randomUUID();
    entryMap.set(String(entry.id), id);

    const isoDate = new Date(String(entry.date)).toISOString().slice(0, 10);

    const { error } = await supabase.from("journal_entries").insert({
      id,
      branch_id: branchMap.get(String(entry.branchId)),
      entry_date: isoDate,
      reference_no: String(entry.referenceNo),
      entry_type: String(entry.entryType),
      description: entry.description ? String(entry.description) : null,
      synced_at: entry.syncedAt ? new Date(String(entry.syncedAt)).toISOString() : new Date().toISOString(),
    });

    if (error) throw new Error(`Failed entry ${entry.id}: ${error.message}`);
  }

  for (const line of journalLines) {
    const debit = Number(Number(line.debit ?? 0).toFixed(2));
    const credit = Number(Number(line.credit ?? 0).toFixed(2));

    const { error } = await supabase.from("journal_lines").insert({
      entry_id: entryMap.get(String(line.entryId)),
      account_code: String(line.accountCode),
      account_name: String(line.accountName),
      ref: line.ref ? String(line.ref) : null,
      debit,
      credit,
    });

    if (error) throw new Error(`Failed line ${line.id}: ${error.message}`);
  }

  sqlite.close();
  console.log("Migration complete.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

