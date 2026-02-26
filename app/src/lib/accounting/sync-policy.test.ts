import test from "node:test";
import assert from "node:assert/strict";
import { isManualSyncConflict } from "@/lib/accounting/sync-policy";

test("isManualSyncConflict returns true only for MANUAL source", () => {
  assert.equal(isManualSyncConflict("MANUAL"), true);
  assert.equal(isManualSyncConflict("SYNC"), false);
  assert.equal(isManualSyncConflict(null), false);
  assert.equal(isManualSyncConflict(undefined), false);
});
