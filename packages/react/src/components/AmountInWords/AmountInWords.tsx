import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { isImpreciseAmount, terbilang } from '@klaveriuzent/essential-ui-core/AmountInWords/terbilang.js';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, ReactNode } from 'react';
import type { TerbilangCase } from '@klaveriuzent/essential-ui-core/AmountInWords/terbilang.js';

export type { TerbilangCase };

/** Parts of an AmountInWords (classNames / styles keys; data-slot="amount-in-words-<part>"). */
export type AmountInWordsPart = 'root' | 'label' | 'text';

export interface AmountInWordsProps extends Omit<HTMLAttributes<HTMLParagraphElement>, 'className' | 'style' | 'children'>, PartProps<AmountInWordsPart> {
  /**
   * The amount; strings keep very large values exact (numbers above Number.MAX_SAFE_INTEGER warn in development).
   * Empty shows "—"; an invalid or too large amount shows "— Invalid amount" and data-invalid="true".
   */
  value?: number | bigint | string | null;
  /** Decimal mark of string values: ',' reads "1.250.000,50". @default '.' */
  decimalSeparator?: '.' | ',';
  /**
   * Language of the words; default ConfigProvider global.lang, otherwise en (the default label follows the same
   * locale, so set label too when lang differs from it). terbilang() alone defaults to id.
   */
  lang?: 'id' | 'en';
  /** Word after the amount; '' for none. @default 'rupiah' */
  currency?: string;
  /** Decimals as "point two five" or as cents ("twenty-five sen"). @default 'point' */
  fraction?: 'point' | 'cents';
  /** Word for cents. @default 'sen' */
  centWord?: string;
  /** Decimals kept (rounded half up). @default 2 */
  precision?: number;
  /** Capitalization. @default 'sentence' */
  capitalize?: TerbilangCase;
  /** Text appended at the end, e.g. "only" */
  suffix?: string;
  /** Text before the words; false hides it. @default locale.label */
  label?: ReactNode | false;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'AmountInWords'>;
}

const DEFAULT_LOCALE = {
  label: 'In words',
  invalid: 'Invalid amount',
  empty: 'No amount yet',
};

const warned = new Set<string>();
function warnOnce(message: string) {
  if (warned.has(message) || typeof console === 'undefined') return;
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;
  if (env === 'production') return;
  warned.add(message);
  console.warn(`essential-ui AmountInWords: ${message}`);
}

const show = (v: unknown) => (typeof v === 'string' ? JSON.stringify(v) : typeof v === 'bigint' ? `${v}n` : String(v));

/**
 * An amount written out in words, as on printed invoices and payment vouchers:
 * "Satu juta dua ratus lima puluh ribu rupiah" / "One million two hundred fifty thousand rupiah".
 *
 * @param {number|bigint|string} value     the amount; strings keep very large values exact. Empty shows "—";
 *                                         invalid or too large shows "— Invalid amount" (locale.invalid),
 *                                         data-invalid="true" on the root and a console warning in development
 * @param {'.'|','} decimalSeparator       decimal mark of string values; ',' reads "1.250.000,50"
 * @param {'id'|'en'} lang                 language of the words; default the ConfigProvider `global.lang`, else 'en'
 * @param {string} currency                word after the amount, default 'rupiah'; '' for none
 * @param {'point'|'cents'} fraction       decimals as "koma dua lima" (default) or as cents ("dua puluh lima sen")
 * @param {string} centWord                word for cents, default 'sen'
 * @param {number} precision               decimals kept, default 2
 * @param {'sentence'|'title'|'upper'|'lower'} capitalize   default 'sentence'
 * @param {string} suffix                  appended text, e.g. 'saja' / 'only'
 * @param {ReactNode|false} label          text before the words, default locale.label; false hides it
 * @param {object} locale                  override texts ({ label, invalid, empty })
 * @param {object} classNames / styles     class / style per part: root, label, text
 *                                         (parts carry data-slot="amount-in-words-<part>")
 * Defaults for every AmountInWords can come from <ConfigProvider components={{ AmountInWords: {...} }}>.
 */
export default function AmountInWords(props: AmountInWordsProps) {
  const {
    value,
    lang: langProp,
    currency = 'rupiah',
    fraction = 'point',
    centWord = 'sen',
    precision = 2,
    capitalize = 'sentence',
    suffix,
    decimalSeparator,
    label,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest
  } = useComponentProps('AmountInWords', props);
  const slot = slots('amount-in-words', { className, style, classNames, styles });
  const locale = useComponentLocale('AmountInWords', DEFAULT_LOCALE, localeProp);
  const fmt = useFormatLocale();
  const lang = langProp ?? (fmt.lang === 'id' ? 'id' : 'en');
  const empty = value == null || (typeof value === 'string' && value.trim() === '');
  let text = '';
  let invalid = false;
  if (!empty) {
    try {
      text = terbilang(value, { lang, currency, fraction, centWord, precision, capitalize, suffix, decimalSeparator });
      if (isImpreciseAmount(value)) warnOnce(`${show(value)} is above Number.MAX_SAFE_INTEGER, so the words may not match; pass it as a string or bigint.`);
    } catch (e) {
      invalid = true;
      warnOnce(`cannot write ${show(value)} in words (${e instanceof Error ? e.message : String(e)}).`);
    }
  }
  const shownLabel = label === undefined ? locale.label : label;
  return (
    <div {...slot('root', 'text-sm leading-relaxed text-ink dark:text-ink-dark')} {...rest} data-invalid={invalid ? 'true' : undefined} data-empty={empty ? 'true' : undefined}>
      {shownLabel !== false && shownLabel != null && <span {...slot('label', 'mr-1 text-ink/65 dark:text-ink-dark/65')}>{shownLabel}:</span>}
      {invalid ? (
        <span {...slot('text', 'font-medium text-danger-strong dark:text-danger-light')}>
          <span aria-hidden="true">— </span>
          {locale.invalid}
        </span>
      ) : empty ? (
        <span {...slot('text', 'text-ink/65 dark:text-ink-dark/65')}>
          <span aria-hidden="true">—</span>
          <span className="sr-only">{locale.empty}</span>
        </span>
      ) : (
        <span {...slot('text', 'italic')}>{text}</span>
      )}
    </div>
  );
}
