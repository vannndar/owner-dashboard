import test from "node:test";
import assert from "node:assert/strict";
import { validateBranchInput, validateBusinessInput } from "@/lib/validation/business";

test("validateBusinessInput accepts valid payload", () => {
  const result = validateBusinessInput({ name: "Laundry Bersih Jaya", type: "Laundry" });
  assert.equal(result.valid, true);
  assert.equal(result.value?.name, "Laundry Bersih Jaya");
});

test("validateBusinessInput rejects short type", () => {
  const result = validateBusinessInput({ name: "Laundry Bersih Jaya", type: "A" });
  assert.equal(result.valid, false);
  assert.match(result.error ?? "", /Jenis bisnis/);
});

test("validateBranchInput rejects empty branch name", () => {
  const result = validateBranchInput({ businessId: "biz-1", name: " ", address: null });
  assert.equal(result.valid, false);
  assert.match(result.error ?? "", /Nama cabang/);
});

test("validateBranchInput accepts optional address", () => {
  const result = validateBranchInput({
    businessId: "biz-1",
    name: "Cabang Barat",
    address: "Jl. Melati No. 10",
  });
  assert.equal(result.valid, true);
  assert.equal(result.value?.address, "Jl. Melati No. 10");
});

