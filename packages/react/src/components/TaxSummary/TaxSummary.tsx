import { useEffect, useRef, useState } from 'react';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import AmountInWords from '../AmountInWords/AmountInWords.tsx';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { formatAmount } from '@klaveriuzent/essential-ui-core/CurrencyInput/currency.js';
import { computeTax } from '@klaveriuzent/essential-ui-core/TaxSummary/tax.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ComponentProps, HTMLAttributes, ReactNode } from 'react';
import type { PphInput, PphOption, RoundingMode, TaxLine, TaxResult, TaxRow } from '@klaveriuzent/essential-ui-core/TaxSummary/tax.js';

export type { PphInput, PphOption, TaxRow };

/** A computeTax() result (the value prop). */
export type TaxBreakdown = TaxResult;

/** Parts of a TaxSummary (classNames / styles keys; data-slot="tax-summary-<part>"). */
export type TaxSummaryPart = 'root' | 'box' | 'list' | 'row' | 'label' | 'value' | 'total' | 'note' | 'words';

/** Built-in texts of a row, passed to rowRender. */
export interface TaxSummaryRowInfo {
  /** The built-in label of the row */
  label: string;
  /** The formatted amount */
  amount: string;
}

export interface TaxSummaryProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style'>, PartProps<TaxSummaryPart> {
  /** Lines to add up: amount, or qty x price like the LineItems value */
  lines?: TaxLine[];
  /** Subtotal when there are no lines. @default 0 */
  subtotal?: number;
  /** A ready computeTax() result; replaces lines, subtotal, and the tax options */
  value?: TaxBreakdown;
  /** PPN (VAT) rate; 0 hides the PPN row. @default 0.11 */
  ppnRate?: number;
  /** DPP ratio (other tax base value), e.g. { ratio: 11/12 } with ppnRate 0.12; label is shown in brackets. @default 1 */
  dpp?: number | { ratio: number; label?: string };
  /** Prices already include PPN; the price before PPN and the PPN are worked back. @default false */
  inclusive?: boolean;
  /** Discount before tax: an amount, or a fraction (0.05 = 5%) with discountType percent. @default 0 */
  discount?: number;
  /** Discount kind. @default 'amount' */
  discountType?: 'amount' | 'percent';
  /** Withholding deducted from the amount payable: a rate (0.02), a preset ('23', '4(2)', '22'), an object, or a list */
  pph?: PphInput | PphInput[] | null | false;
  /** Rounding of every amount. @default 'round' */
  rounding?: RoundingMode;
  /** Decimal places (0 = whole rupiah). @default 0 */
  precision?: number;
  /** Always show the DPP row. @default false */
  showDpp?: boolean;
  /** Prefix of money values; default ConfigProvider currencySymbol or "Rp". @default 'Rp' */
  currency?: string;
  /** Add the amount in words; true = amount payable (or total without PPh). @default false */
  inWords?: boolean | 'total' | 'payable';
  /** AmountInWords props for the words line (lang, currency, suffix, ...) */
  wordsProps?: Partial<ComponentProps<typeof AmountInWords>>;
  /** Show how the amounts were worked out under the list: the rounding rule and the PPN formula. @default false */
  showMethod?: boolean;
  /** Announce the final amount (amount payable, or total) to screen readers about half a second after it changes. @default true */
  announce?: boolean;
  /** Texts: subtotal, discount, net, dpp, ppn, total, pph, payable, inWords, inclusiveNote, deducted, dppTitle, ppnTitle, pphTitle, discountClamped, invalidPph, roundingNote */
  locale?: ComponentLocaleProp<'TaxSummary'>;
  /** Draw the content of one row yourself; the tax math stays the same. info holds the built-in label and formatted amount */
  rowRender?: (row: TaxRow, info: TaxSummaryRowInfo) => ReactNode;
}

const DEFAULT_LOCALE = {
  subtotal: 'Subtotal',
  discount: 'Discount',
  net: 'Price before VAT',
  dpp: 'Tax base',
  ppn: 'VAT',
  total: 'Total',
  pph: 'Withholding tax',
  payable: 'Amount payable',
  inWords: 'In words',
  label: 'Totals and taxes',
  inclusiveNote: 'Prices include VAT',
  deducted: 'minus',
  dppTitle: '',
  ppnTitle: 'Value added tax',
  pphTitle: 'Income tax withheld',
  discountClamped: 'Discount limited to the subtotal',
  invalidPph: (type: string) => `Unknown withholding type "${type}"; row skipped`,
  roundingNote: (mode: 'round' | 'floor' | 'ceil', precision: number) =>
    `${mode === 'floor' ? 'Rounded down' : mode === 'ceil' ? 'Rounded up' : 'Rounded'} to ${precision ? `${precision} decimal places` : 'whole units'}`,
};

const ANNOUNCE_DELAY = 500;

/**
 * Invoice totals with Indonesian taxes, right-aligned: subtotal, discount, DPP, PPN, total, PPh
 * withheld and the amount payable, optionally with the amount in words. Pass `lines` (e.g. the
 * LineItems value) or a `subtotal`, plus the tax options; or a ready breakdown from computeTax().
 * Rates are options: the app decides which rules apply.
 *
 * @param {{qty?,price?,amount?}[]} lines   lines to add up (amount, or qty x price)
 * @param {number} subtotal                 used when there are no lines
 * @param {object} value                    a computeTax() result; overrides lines / subtotal / tax options
 * @param {number} ppnRate                  default 0.11; 0 hides the PPN row
 * @param {number|{ratio,label?}} dpp       DPP ratio ("DPP nilai lain"), e.g. { ratio: 11/12 } with ppnRate 0.12
 * @param {boolean} inclusive               prices already include PPN
 * @param {number} discount / discountType  'amount' (default) or 'percent' (0.05 = 5%); before tax
 * @param {number|string|object|Array} pph  withholding: 0.02, '23', '4(2)', { label, rate, base }, or a list
 * @param {'round'|'floor'|'ceil'} rounding default 'round'
 * @param {number} precision                decimal places, default 0 (whole rupiah)
 * @param {boolean} showDpp                 always show the DPP row
 * @param {string} currency                 prefix of money values, default ConfigProvider currencySymbol or "Rp"
 * @param {boolean|'total'|'payable'} inWords  add the amount in words; true = payable (or total without PPh)
 * @param {object} wordsProps               AmountInWords props (lang, currency, suffix, capitalize, ...)
 * @param {boolean} showMethod             show the rounding rule and the PPN formula under the list
 * @param {boolean} announce                announce the final amount to screen readers after it changes (default true)
 * One rounding mode applies to every amount, the discount included. Deducted rows (discount, PPh) show a real
 * minus sign and a hidden word for screen readers; abbreviations (DPP, PPN, PPh) carry their full name as a title.
 * @param {(row, info) => ReactNode} rowRender   own content of a row; row: { key, type, value, rate?, strong?, negative? },
 *                                          info: { label, amount } (the built-in texts)
 * @param {object} locale                   override texts
 * @param {object} classNames / styles      class / style per part: root, box, list, row, label, value, total, note, words
 *        (parts carry data-slot="tax-summary-<part>"; the total and payable rows are "total" and also take the row class)
 * Defaults for every TaxSummary can come from <ConfigProvider components={{ TaxSummary: {...} }}>.
 */
export default function TaxSummary(props: TaxSummaryProps) {
  const {
  lines,
  subtotal,
  value,
  ppnRate = 0.11,
  dpp,
  inclusive = false,
  discount = 0,
  discountType = 'amount',
  pph,
  rounding = 'round',
  precision = 0,
  showDpp = false,
  currency: currencyProp,
  inWords = false,
  wordsProps,
  rowRender,
  showMethod = false,
  announce = true,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  ...rest
  } = useComponentProps('TaxSummary', props);
  const slot = slots('tax-summary', { className, style, classNames, styles });
  const locale = useComponentLocale('TaxSummary', DEFAULT_LOCALE, localeProp);
  const fmt = useFormatLocale();
  const currency = currencyProp === undefined ? (fmt.currencySymbol ?? 'Rp') : currencyProp;
  const sep = { group: fmt.groupSeparator ?? '.', decimal: fmt.decimalSeparator ?? ',' };
  const money = (n: number) => `${currency ? `${currency} ` : ''}${formatAmount(n, { precision, ...sep })}`;
  const pct = (r: number) => `${String(Math.round(r * 10000) / 100).replace('.', sep.decimal)}%`;

  const sum =
    value ??
    computeTax(Array.isArray(lines) ? lines : (subtotal ?? 0), { ppnRate, dpp, inclusive, discount, discountType, pph, rounding, precision, showDpp });

  const labelOf = (row: TaxRow): string => {
    switch (row.type) {
      case 'discount':
        return row.rate != null ? `${locale.discount} ${pct(row.rate)}` : locale.discount;
      case 'dpp':
        return row.label ? `${locale.dpp} (${row.label})` : locale.dpp;
      case 'ppn':
        return `${locale.ppn} ${pct(row.rate ?? 0)}`;
      case 'pph':
        // names what the rate applies to (a value saved before the base was kept has none)
        return `${row.label || locale.pph} ${pct(row.rate ?? 0)}${row.base == null ? '' : ` \u00d7 ${money(row.base)}`}`;
      default:
        return locale[row.type] ?? row.type;
    }
  };

  // the token of a label that is an abbreviation, with its full name
  const abbrOf = (row: TaxRow): [string, string] | null => {
    if (row.type === 'dpp') return [locale.dpp, locale.dppTitle];
    if (row.type === 'ppn') return [locale.ppn, locale.ppnTitle];
    if (row.type === 'pph') return [row.label ? (row.label.startsWith('PPh') ? 'PPh' : '') : locale.pph, locale.pphTitle];
    return null;
  };
  const labelNode = (row: TaxRow, label: string): ReactNode => {
    const [token, title] = abbrOf(row) ?? ['', ''];
    if (!token || !title || title === token || !label.startsWith(token)) return label;
    return (
      <>
        <abbr title={title}>{token}</abbr>
        {label.slice(token.length)}
      </>
    );
  };

  // polite announcement of the final amount, only after it changed and settled (not on first render)
  const finalKey = sum.pphLines?.length ? 'payable' : 'total';
  const finalValue = sum[finalKey];
  const finalText = `${locale[finalKey]} ${money(finalValue)}`;
  const announced = useRef(finalValue);
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!announce) {
      announced.current = finalValue;
      return undefined;
    }
    if (announced.current === finalValue) return undefined;
    const timer = setTimeout(() => {
      announced.current = finalValue;
      setMessage(finalText);
    }, ANNOUNCE_DELAY);
    return () => clearTimeout(timer);
  }, [announce, finalValue, finalText]);

  const isInclusive = value ? Boolean(value.inclusive) : inclusive;
  const ppnRow = sum.rows.find((r) => r.type === 'ppn');
  const dppRow = sum.rows.find((r) => r.type === 'dpp');
  const method = showMethod
    ? [
        locale.roundingNote(sum.rounding ?? rounding, sum.precision ?? precision),
        ppnRow && `${locale.ppn} ${pct(ppnRow.rate ?? 0)} \u00d7 ${locale.dpp}${dppRow?.label ? ` ${dppRow.label}` : ''}`,
      ]
        .filter(Boolean)
        .join(' \u00b7 ')
    : '';
  const noteCls = 'mt-1 text-right text-xs text-ink/65 dark:text-ink-dark/65';

  const wordsKey = inWords === true ? (sum.pphLines?.length ? 'payable' : 'total') : inWords || null;

  return (
    <div role="group" aria-label={rest['aria-labelledby'] ? undefined : locale.label} {...rest} {...slot('root', 'flex justify-end text-ink dark:text-ink-dark')}>
      <div {...slot('box', 'w-full max-w-sm')}>
        <dl {...slot('list', 'text-sm')}>
          {sum.rows.map((row) => {
            const isTotal = row.type === 'total' || row.type === 'payable';
            const base = cx('flex items-baseline justify-between gap-4 py-1', isTotal && 'mt-1 border-t border-line pt-2 dark:border-line-dark', row.strong && 'font-semibold');
            const rowProps = isTotal ? slot('total', slot.cls('row', base), slot.sty('row')) : slot('row', base);
            const label = labelOf(row);
            const amount = row.negative ? `\u2212${money(row.value)}` : money(row.value);
            return (
              <div key={row.key} data-type={row.type} {...rowProps}>
                {rowRender ? (
                  rowRender(row, { label, amount })
                ) : (
                  <>
                    <dt {...slot('label', cx(!row.strong && 'text-ink/65 dark:text-ink-dark/65'))}>{labelNode(row, label)}</dt>
                    <dd {...slot('value', cx('whitespace-nowrap tabular-nums', row.strong && 'text-base'))}>
                      {row.negative ? (
                        <>
                          <span className="sr-only">{locale.deducted} </span>
                          <span aria-hidden="true">{'\u2212'}</span>
                          {money(row.value)}
                        </>
                      ) : (
                        amount
                      )}
                    </dd>
                  </>
                )}
              </div>
            );
          })}
        </dl>
        {isInclusive && <p {...slot('note', noteCls)}>{locale.inclusiveNote}</p>}
        {sum.discountClamped && (
          <p data-type="discount-clamped" {...slot('note', noteCls)}>
            {locale.discountClamped}
          </p>
        )}
        {sum.invalidPph?.map((type) => (
          <p key={type} data-type="error" {...slot('note', 'mt-1 text-right text-xs text-danger dark:text-danger-light')}>
            {locale.invalidPph(type)}
          </p>
        ))}
        {method && (
          <p data-type="method" {...slot('note', noteCls)}>
            {method}
          </p>
        )}
        {wordsKey && (
          <AmountInWords
            value={sum[wordsKey]}
            label={locale.inWords}
            precision={precision}
            {...wordsProps}
            className={tw(slot.cls('words', 'mt-2 border-t border-line pt-2 text-right dark:border-line-dark'), wordsProps?.className)}
            style={slot.sty('words', wordsProps?.style)}
          />
        )}
      </div>
      <div className="sr-only" aria-live="polite" aria-atomic="true" data-slot="tax-summary-status">
        {message}
      </div>
    </div>
  );
}
