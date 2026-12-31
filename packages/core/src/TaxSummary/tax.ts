// Indonesian invoice tax breakdown: discount, DPP, PPN (VAT) and PPh withholding (plain .js so node:test can check it).
// Rates are options, not policy: the app is responsible for the rules that apply to its documents.

import { amountOf, isAmount, toAmount } from '../LineItems/lineItems.ts';

// numbers and numeric text ("12.5") count; NaN, Infinity and other values are 0
const num = toAmount;

export type RoundingMode = 'round' | 'floor' | 'ceil';

/**
 * One withholding (PPh) entry of the `pph` option.
 */
export interface PphOption {
  key?: string;
  /** A preset key: '23', '4(2)' or '22'. */
  type?: string | number;
  label?: string;
  /** e.g. 0.02; overrides the preset's rate. */
  rate?: number;
  /** Amount the rate applies to (default 'net'). */
  base?: 'net' | 'dpp';
}

/** A rate (0.02), a preset key ('23') or an entry. */
export type PphInput = number | string | PphOption;

export interface PphLine {
  key: string;
  label: string | undefined;
  rate: number;
  base: 'net' | 'dpp';
}

export interface TaxOptions {
  /** PPN (VAT) rate, default 0.11; 0 for none. */
  ppnRate?: number;
  /** DPP ratio ("DPP nilai lain"), default 1. */
  dpp?: number | { ratio: number; label?: string };
  /** Prices already include PPN. */
  inclusive?: boolean;
  /** An amount, or a fraction (0.05 = 5%) with discountType 'percent'. */
  discount?: number;
  discountType?: 'amount' | 'percent';
  /** Withholding deducted from the payable amount. */
  pph?: PphInput | PphInput[] | null | false;
  /** Applied to every computed amount (default 'round'). */
  rounding?: RoundingMode;
  /** Decimals kept (default 0 = whole rupiah). */
  precision?: number;
  /** Always include the DPP row. */
  showDpp?: boolean;
}

/** A row for display. */
export interface TaxRow {
  key: string;
  type: 'subtotal' | 'discount' | 'net' | 'dpp' | 'ppn' | 'total' | 'pph' | 'payable';
  value: number;
  rate?: number;
  ratio?: number;
  label?: string | null;
  negative?: boolean;
  strong?: boolean;
  /** PPh row: the amount the rate applies to. */
  base?: number;
  /** Discount row: the asked discount was more than the subtotal and was limited to it. */
  clamped?: boolean;
}

export interface TaxResult {
  subtotal: number;
  discount: number;
  /** Price after discount, without PPN. */
  net: number;
  dpp: number;
  ppn: number;
  /** net + PPN. */
  total: number;
  pph: number;
  /** total - pph. */
  payable: number;
  pphLines: Array<PphLine & { amount: number }>;
  rows: TaxRow[];
  /** Prices included PPN (kept so a stored result still shows the note). */
  inclusive?: boolean;
  /** The asked discount was more than the subtotal and was limited to it. */
  discountClamped?: boolean;
  /** Rounding mode and decimals used for every amount, discount included. */
  rounding?: RoundingMode;
  precision?: number;
  /** PPh types that were not known and had no rate; these entries were skipped. */
  invalidPph?: string[];
}

/** One invoice line for computeTax: an amount, or qty x price as in LineItems. */
export interface TaxLine {
  qty?: number | null;
  price?: number | null;
  amount?: number | null;
}

/**
 * Withholding presets for the `pph` option ('23', '4(2)', '22'); override the rate when it differs.
 */
export const PPH_PRESETS: Record<string, { label: string; rate: number }> = {
  23: { label: 'PPh 23', rate: 0.02 },
  '4(2)': { label: 'PPh 4(2)', rate: 0.1 },
  22: { label: 'PPh 22', rate: 0.015 },
};

/**
 * Rounds to `precision` decimals with 'round' (half away from zero), 'floor' or 'ceil'.
 * Float noise is removed first, so 100000 * 0.11 ceils to 11000, not 11001.
 */
export function roundAmount(value: number, mode: RoundingMode = 'round', precision = 0): number {
  const f = 10 ** precision;
  const v = Number((num(value) * f).toFixed(6));
  let r: number;
  if (mode === 'floor') r = Math.floor(v);
  else if (mode === 'ceil') r = Math.ceil(v);
  else r = Math.sign(v) * Math.round(Math.abs(v));
  return r / f + 0; // + 0 turns -0 into 0
}

/**
 * The `pph` option as a list of { key, label, rate, base }.
 * An unknown type without a rate throws, or with `onInvalid` is reported and skipped.
 */
export function normalizePph(pph: PphInput | PphInput[] | null | false | undefined, onInvalid?: (type: string) => void): PphLine[] {
  if (pph == null || pph === false) return [];
  const list = Array.isArray(pph) ? pph : [pph];
  return list.flatMap((p, i): PphLine[] => {
    const item: PphOption = typeof p === 'number' ? { rate: p } : typeof p === 'string' ? { type: p } : { ...p };
    const preset = item.type != null ? PPH_PRESETS[item.type] : undefined;
    if (item.type != null && !preset && item.rate == null) {
      // with onInvalid the entry is reported and skipped; without it the old error stays
      if (onInvalid) {
        onInvalid(String(item.type));
        return [];
      }
      throw new TypeError(`computeTax: unknown PPh type "${item.type}" without a rate`);
    }
    return [{
      key: item.key ?? `pph-${i}`,
      label: item.label ?? preset?.label,
      rate: num(item.rate ?? preset?.rate),
      base: item.base ?? 'net',
    }];
  });
}

/**
 * 11/12 -> "11/12", 1 -> "1"; null when no small fraction matches.
 */
export function ratioLabel(ratio: number): string | null {
  if (Number.isInteger(ratio)) return String(ratio);
  for (let d = 2; d <= 100; d++) {
    const n = Math.round(ratio * d);
    if (Math.abs(n / d - ratio) < 1e-9) return `${n}/${d}`;
  }
  return null;
}

/**
 * Invoice totals with Indonesian taxes.
 *
 * options:
 *   ppnRate (0.11)  PPN (VAT) rate; 0 for none
 *   dpp (1)  DPP ratio ("DPP nilai lain"), e.g. { ratio: 11/12 } with ppnRate 0.12
 *   inclusive (false)  prices already include PPN
 *   discount (0)  amount, or a fraction (0.05 = 5%) with discountType 'percent'; taken off before tax
 *   pph  withholding deducted from the payable amount: a rate (0.02), a preset key ('23', '4(2)', '22'),
 *        { type?, label?, rate?, base?: 'net'|'dpp' }, or a list of them
 *   rounding ('round')  applied to every computed amount, the discount included; precision (0)  decimals kept
 *   showDpp (false)  always include the DPP row
 * Result: net = price after discount without PPN; total = net + PPN; payable = total - pph;
 * rows = [{ key, type, value, rate?, label?, negative?, strong?, clamped? }] for display.
 * Also returned: inclusive, rounding, precision, discountClamped (discount limited to the subtotal) and
 * invalidPph (unknown PPh types without a rate; skipped instead of throwing).
 *
 * @param input  the subtotal, or lines (amount, or qty x price as in LineItems)
 */
export function computeTax(input: number | TaxLine[], options: TaxOptions = {}): TaxResult {
  const {
    ppnRate = 0.11,
    dpp: dppOption = 1,
    inclusive = false,
    discount: discountValue = 0,
    discountType = 'amount',
    pph: pphOption,
    rounding = 'round',
    precision = 0,
    showDpp = false,
  } = options;
  const R = (v: number): number => roundAmount(v, rounding, precision);
  const ratio = typeof dppOption === 'number' ? dppOption : num(dppOption?.ratio ?? 1);
  const rate = num(ppnRate);

  const subtotal = Array.isArray(input)
    ? R(input.reduce((s, row) => s + (isAmount(row?.amount) ? num(row.amount) : amountOf(row, precision)), 0))
    : R(num(input));
  // never below 0 (a negative discount must not raise the total) nor above the subtotal
  const askedDiscount = discountType === 'percent' ? subtotal * num(discountValue) : num(discountValue);
  const discountClamped = R(askedDiscount) > subtotal;
  const discount = R(Math.max(0, Math.min(subtotal, askedDiscount)));
  const afterDiscount = subtotal - discount;

  let net: number;
  let ppn!: number; // set in both branches below (inclusive here, otherwise after the DPP)
  if (inclusive) {
    net = R(afterDiscount / (1 + ratio * rate));
    ppn = R(afterDiscount - net);
  } else {
    net = afterDiscount;
  }
  const dpp = R(net * ratio);
  if (!inclusive) ppn = R(dpp * rate);
  const total = R(net + ppn);

  const invalidPph: string[] = [];
  const pphLines = normalizePph(pphOption, (type) => invalidPph.push(type)).map((p) => ({ ...p, amount: R((p.base === 'dpp' ? dpp : net) * p.rate) }));
  const pph = R(pphLines.reduce((s, p) => s + p.amount, 0));
  const payable = R(total - pph);

  const rows: TaxRow[] = [{ key: 'subtotal', type: 'subtotal', value: subtotal }];
  if (discount > 0) rows.push({ key: 'discount', type: 'discount', value: discount, negative: true, ...(discountType === 'percent' ? { rate: num(discountValue) } : {}), ...(discountClamped ? { clamped: true } : {}) });
  if (inclusive && rate > 0) rows.push({ key: 'net', type: 'net', value: net });
  if (ratio !== 1 || showDpp) rows.push({ key: 'dpp', type: 'dpp', value: dpp, ratio, label: (typeof dppOption === 'object' && dppOption?.label) || (ratio !== 1 ? ratioLabel(ratio) : null) });
  if (rate > 0) rows.push({ key: 'ppn', type: 'ppn', value: ppn, rate });
  rows.push({ key: 'total', type: 'total', value: total, strong: pphLines.length === 0 });
  for (const p of pphLines) rows.push({ key: p.key, type: 'pph', value: p.amount, rate: p.rate, base: p.base === 'dpp' ? dpp : net, label: p.label, negative: true });
  if (pphLines.length) rows.push({ key: 'payable', type: 'payable', value: payable, strong: true });

  return { subtotal, discount, net, dpp, ppn, total, pph, payable, pphLines, rows, inclusive, discountClamped, rounding, precision, invalidPph };
}

export default computeTax;
