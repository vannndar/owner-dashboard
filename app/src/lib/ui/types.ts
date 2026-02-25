export type UiDensity = "comfortable" | "compact";
export type UiTone = "default" | "brand" | "success" | "danger" | "warning" | "info";
export type StatusTone = "neutral" | "positive" | "negative" | "warning" | "info";
export type ColorTone = "brand" | "positive" | "negative" | "warning" | "info" | "muted";
export type AccountToneMap = Record<
  "ASET" | "LIABILITAS" | "EKUITAS" | "PENDAPATAN" | "BEBAN" | "KONTRA_ASET",
  ColorTone
>;
