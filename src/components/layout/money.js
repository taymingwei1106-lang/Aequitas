import formatCurrency from "../../utils/formatCurrency";

/* Shared money formatting for the page layouts. */
export const rm = (value) => `RM ${formatCurrency(Math.abs(Number(value) || 0))}`;
export const signed = (value) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${rm(value)}`;
export const flowColor = (value) =>
  value > 0 ? "var(--color-success)" : value < 0 ? "var(--color-danger)" : "var(--color-text-secondary)";
export const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);
