// Totals for LineItems (plain .js so node:test can check it).

// tax.ts imports this file too: isAmount and toAmount are function declarations so they exist
// before either module has finished loading, whichever is imported first
import { roundAmount } from '../TaxSummary/tax.ts';

const NUMERIC_TEXT = /^[+-]?(\d+\.?\d*|\.\d+)$/;
/**
 * Whether a value counts as a number in totals: a finite number, or text that is a plain decimal number ("5", "12.5").
 */
export function isAmount(v: unknown): v is number | string {
  return typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' && NUMERIC_TEXT.test(v.trim());
}
/**
 * A value as a number for totals: numbers and numeric text ("12.5") as they are; NaN, Infinity and anything else 0.
 */
export function toAmount(v: unknown): number {
  return isAmount(v) ? Number(typeof v === 'string' ? v.trim() : v) : 0;
}
const num = toAmount;
// same rounding as computeTax: half away from zero, float noise removed first
const round = (v: number, precision: number): number => roundAmount(v, 'round', precision);

/** One line: quantity and unit price (numeric text such as "12.5" counts). */
export interface LineAmountInput {
  qty?: number | string | null;
  price?: number | string | null;
}

/**
 * Amount of one line: quantity x unit price (missing values count as 0).
 */
export const amountOf = (row: LineAmountInput | null | undefined, precision = 0): number => round(num(row?.qty) * num(row?.price), precision);

/**
 * Subtotal of all lines, discount (an amount, or a fraction like 0.05 when discountType is 'percent';
 * never below 0 or above the subtotal, so a negative discount cannot raise the total),
 * tax on what remains (taxRate 0.11 = PPN 11%), and the grand total. Each step is rounded to `precision`.
 */
export function totals(
  rows: LineAmountInput[] | null | undefined,
  {
    taxRate = 0,
    discount = 0,
    discountType = 'amount',
    precision = 0,
  }: { taxRate?: number; discount?: number; discountType?: 'amount' | 'percent'; precision?: number } = {},
): { subtotal: number; discount: number; tax: number; total: number } {
  const subtotal = round((rows ?? []).reduce((sum, r) => sum + amountOf(r, precision), 0), precision);
  const off = round(Math.max(0, Math.min(subtotal, discountType === 'percent' ? subtotal * num(discount) : num(discount))), precision);
  const taxable = subtotal - off;
  const tax = round(taxable * num(taxRate), precision);
  return { subtotal, discount: off, tax, total: round(taxable + tax, precision) };
}

let seq = 0;
/** A key for a new line that stays unique within the page session. */
export const newLineKey = (): string => `line-${Date.now().toString(36)}-${(seq++).toString(36)}`;

const isEmpty = (v: unknown): boolean => v == null || (typeof v === 'string' && v.trim() === '');

/** A line the user has not filled in: no item, no unit and no price (the quantity alone does not count). */
export interface BlankLineInput {
  item?: unknown;
  unit?: unknown;
  price?: unknown;
}

/**
 * Whether a line is still blank: no item, no unit and no price. A new line (qty 1) and the starting
 * empty line count as blank; drop them before saving: `lines.filter((l) => !isBlankLine(l))`.
 */
export const isBlankLine = (line: BlankLineInput | null | undefined): boolean => isEmpty(line?.item) && isEmpty(line?.unit) && isEmpty(line?.price);

/** Built-in problems of one line: the key of the locale text per field. */
export interface LineIssues {
  qty?: 'qtyPositive';
  price?: 'priceNegative';
}

/**
 * Built-in checks of one line: a quantity that is filled in must be above 0, a price must not be below 0.
 * Empty fields are not flagged, so a new line shows no error before the user types.
 */
export function lineIssues(line: LineAmountInput | null | undefined): LineIssues {
  const out: LineIssues = {};
  if (isAmount(line?.qty) && toAmount(line?.qty) <= 0) out.qty = 'qtyPositive';
  if (isAmount(line?.price) && toAmount(line?.price) < 0) out.price = 'priceNegative';
  return out;
}
