import type { AccountToneMap } from "@/lib/ui/types";

export const ACCOUNT_LABELS: Record<keyof AccountToneMap, string> = {
  ASET: "Aset",
  LIABILITAS: "Liabilitas",
  EKUITAS: "Ekuitas",
  PENDAPATAN: "Pendapatan",
  BEBAN: "Beban",
  KONTRA_ASET: "Kontra Aset",
};

export const ACCOUNT_TONE_MAP: AccountToneMap = {
  ASET: "info",
  LIABILITAS: "warning",
  EKUITAS: "brand",
  PENDAPATAN: "positive",
  BEBAN: "negative",
  KONTRA_ASET: "warning",
};
