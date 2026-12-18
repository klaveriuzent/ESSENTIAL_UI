import { useRef } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { Printer } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import Button from '../Button/Button.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { printCss, sheetSize } from '@klaveriuzent/essential-ui-core/PrintLayout/printUtils.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, Key, ReactNode, TableHTMLAttributes } from 'react';

/** Parts of a PrintLayout (classNames / styles keys; data-slot="print-layout-<part>"). */
export type PrintLayoutPart = 'root' | 'toolbar' | 'page' | 'header' | 'company' | 'meta' | 'body' | 'signatures' | 'signature' | 'footer';

/** Parts of a PrintLayout.Table (data-slot="print-table-<part>"). */
export type PrintLayoutTablePart = 'root' | 'header-row' | 'header-cell' | 'row' | 'cell' | 'summary';

/** The letterhead of a PrintLayout. */
export interface PrintLayoutCompany {
  /** Company name */
  name?: ReactNode;
  /** Logo: an image URL or an element */
  logo?: string | ReactNode;
  /** Address (line breaks are kept) */
  address?: ReactNode;
  /** Phone, e-mail, ... */
  contact?: ReactNode;
}

/** A fact on the right of the letterhead (date, reference, ...). */
export interface PrintLayoutMetaItem {
  /** Unique key (default the position) */
  key?: Key;
  /** Fact name */
  label: ReactNode;
  /** Fact value */
  value: ReactNode;
}

/** A signature box. */
export interface PrintLayoutSignature {
  /** Unique key (default the position) */
  key?: Key;
  /** Role above the box, e.g. "Approved by" */
  role: ReactNode;
  /** Name under the line (default a "Name" placeholder) */
  name?: ReactNode;
  /** Job title under the name */
  title?: ReactNode;
  /** Date (default a blank line) */
  date?: ReactNode;
  /** Signature image or element inside the box */
  signature?: ReactNode;
}

/** Paper size of a PrintLayout. */
export type PrintPaperSize = 'A3' | 'A4' | 'A5' | 'Letter' | 'Legal';

/** Callbacks of PrintLayout.print(element, options). */
export interface PrintSheetOptions {
  /** Before the print dialog */
  onBeforePrint?: () => void;
  /** After the print dialog */
  onAfterPrint?: () => void;
}

export interface PrintLayoutProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'title'>, PartProps<PrintLayoutPart> {
  /** Letterhead: name, logo (URL or element), address, contact. @default {} */
  company?: PrintLayoutCompany;
  /** Document title, e.g. "PURCHASE ORDER" */
  title?: ReactNode;
  /** Document number */
  number?: ReactNode;
  /** Facts on the right of the letterhead */
  meta?: PrintLayoutMetaItem[];
  /** Signature boxes. @default [] */
  signatures?: PrintLayoutSignature[];
  /** Note at the bottom of the sheet */
  footer?: ReactNode;
  /** Short text in the bottom left margin of every printed page */
  footerNote?: string;
  /** Paper size. @default 'A4' */
  size?: PrintPaperSize;
  /** Paper orientation. @default 'portrait' */
  orientation?: 'portrait' | 'landscape';
  /** Paper margin (on screen and printed). @default '14mm' */
  margin?: string;
  /** The Print button above the sheet. @default true */
  toolbar?: boolean;
  /** Extra content next to the Print button */
  toolbarExtra?: ReactNode;
  /** Before the print dialog */
  onBeforePrint?: () => void;
  /** After the print dialog */
  onAfterPrint?: () => void;
  /** Texts: print, pageText(page, pages) → text parts, hint, signedBy, date */
  locale?: ComponentLocaleProp<'PrintLayout'>;
  /** Document content */
  children?: ReactNode;
}

/** A row of a PrintLayout.Table: values by column key. */
export type PrintTableRow = { key?: Key } & Record<string, unknown>;

/** A column of a PrintLayout.Table. */
export interface PrintLayoutTableColumn {
  /** Unique key, also the row field shown */
  key: string;
  /** Header text */
  title?: ReactNode;
  /** Text alignment. @default 'left' */
  align?: 'left' | 'right' | 'center';
  /** Column width */
  width?: number | string;
  /** Your own cell content */
  render?: { render(value: unknown, row: PrintTableRow, index: number): ReactNode }['render'];
}

/** A summary row at the foot of a PrintLayout.Table. */
export interface PrintLayoutTableSummary {
  /** Text, right-aligned over all but the last column */
  label: ReactNode;
  /** Value in the last column */
  value: ReactNode;
  /** Bold row */
  strong?: boolean;
}

export interface PrintLayoutTableProps extends Omit<TableHTMLAttributes<HTMLTableElement>, 'className' | 'style' | 'children' | 'summary'>, PartProps<PrintLayoutTablePart> {
  /** Columns; render for your own content. @default [] */
  columns?: PrintLayoutTableColumn[];
  /** Rows. @default [] */
  data?: PrintTableRow[];
  /** Summary rows at the foot (label + value). @default [] */
  summary?: PrintLayoutTableSummary[];
}

const SIGNATURE_COLS: Record<number, string> = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4' };

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Printer };

const DEFAULT_LOCALE: ComponentLocale<'PrintLayout'> = {
  print: 'Print',
  pageText: (page, pages) => ['Page ', page, ' of ', pages],
  hint: 'Prints this document only, on its own pages.',
  signedBy: 'Name',
  date: 'Date',
};

/**
 * Prints one sheet: copies it into a container directly under <body>, switches the page into print
 * mode (only that copy is printed), opens the print dialog, and cleans up afterwards.
 */
export function printSheet(sheet: HTMLElement | null | undefined, { onBeforePrint, onAfterPrint }: PrintSheetOptions = {}): void {
  if (!sheet || typeof window === 'undefined') return;
  const portal = document.createElement('div');
  portal.className = 'eui-print-portal';
  const copy = sheet.cloneNode(true) as HTMLElement;
  // a cloned canvas starts blank: draw each one (a Signature, a chart) from its original
  const canvases = sheet.querySelectorAll('canvas');
  copy.querySelectorAll('canvas').forEach((c, i) => {
    const src = canvases[i];
    if (!src?.width || !src.height) return;
    try {
      c.getContext('2d')?.drawImage(src, 0, 0);
    } catch {
      // a canvas tainted by another site's image stays blank
    }
  });
  portal.appendChild(copy);
  document.body.appendChild(portal);
  document.documentElement.classList.add('eui-print-mode');
  let done = false;
  const cleanup = () => {
    if (done) return;
    done = true;
    document.documentElement.classList.remove('eui-print-mode');
    portal.remove();
    window.removeEventListener('afterprint', cleanup);
    onAfterPrint?.();
  };
  window.addEventListener('afterprint', cleanup);
  onBeforePrint?.();
  window.print();
  // browsers whose print() returns before the dialog closes still fire afterprint; this is the fallback
  setTimeout(cleanup, 1000);
}

/** Signature boxes at the bottom of a document: role, space to sign, name, title, date. */
function Signatures({ items = [], locale, slot }: { items?: PrintLayoutSignature[]; locale: ComponentLocale<'PrintLayout'>; slot: Slot<PrintLayoutPart> }) {
  if (!items.length) return null;
  const cols = SIGNATURE_COLS[Math.min(items.length, 4)];
  const one = slot('signature', 'flex flex-col items-center');
  return (
    <div {...slot('signatures', cx('eui-print-avoid-break mt-10 grid gap-6 text-center text-[11px]', cols))}>
      {items.map((s, i) => (
        <div key={s.key ?? i} {...one}>
          <div className="font-medium">{s.role}</div>
          <div className="flex h-20 items-center justify-center">{s.signature ?? null}</div>
          <div className="w-full border-t border-neutral-500 pt-1 font-semibold">{s.name ?? <span className="text-neutral-500">{locale.signedBy}</span>}</div>
          {s.title && <div className="text-neutral-600">{s.title}</div>}
          <div className="text-neutral-500">
            {locale.date}: {s.date ?? '__________'}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * A print-ready document sheet (A4 by default): company letterhead, document title / number / date,
 * your content, signature boxes, and page numbers on paper. On screen it shows as a white page with a
 * Print button; printing sends only this sheet to the printer.
 *
 * @param {{ name, logo?, address?, contact? }} company   letterhead; logo: an image URL or an element
 * @param {React.ReactNode} title        document title, e.g. "PURCHASE ORDER"
 * @param {React.ReactNode} number       document number
 * @param {{label, value}[]} meta        facts on the right of the letterhead (date, reference, ...)
 * @param {{ role, name?, title?, date?, signature? }[]} signatures
 * @param {React.ReactNode} footer       note at the bottom of the sheet (screen and paper)
 * @param {string} footerNote            short text in the bottom left margin of every printed page
 * @param {'A3'|'A4'|'A5'|'Letter'|'Legal'} size
 * @param {'portrait'|'landscape'} orientation
 * @param {string} margin                printed page margin (default '14mm'); also the sheet padding on screen
 * @param {boolean} toolbar              show the Print button above the sheet (default true)
 * @param {React.ReactNode} toolbarExtra content next to the Print button
 * @param {() => void} onBeforePrint / onAfterPrint
 * @param {object} locale                print, pageText(page, pages) -> text parts, hint, signedBy, date
 * @param {object} classNames / styles   class / style per part: root, toolbar, page, header, company, meta, body,
 *                                       signatures, signature, footer (data-slot="print-layout-<part>"); the
 *                                       page's classes are printed too
 * Defaults for every PrintLayout can come from <ConfigProvider components={{ PrintLayout: {...} }}>.
 */
export default function PrintLayout(props: PrintLayoutProps) {
  const {
    company = {},
    title,
    number,
    meta = [],
    signatures = [],
    footer,
    footerNote,
    size = 'A4',
    orientation = 'portrait',
    margin = '14mm',
    toolbar = true,
    toolbarExtra,
    onBeforePrint,
    onAfterPrint,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('PrintLayout', props);
  const slot = slots('print-layout', { className, style, classNames, styles });
  const { Printer } = useIcons(ICONS);
  const locale = useComponentLocale('PrintLayout', DEFAULT_LOCALE, localeProp);
  const sheetRef = useRef<HTMLElement>(null);
  const [w, h] = sheetSize(size, orientation);
  const css = printCss({ size, orientation, margin, pageText: locale.pageText, footerNote });

  const logo =
    typeof company.logo === 'string' ? <img src={company.logo} alt="" className="h-12 w-auto object-contain" /> : company.logo ?? null;

  return (
    <div {...rest} {...slot('root', 'grid gap-3')}>
      <style>{css}</style>
      {toolbar && (
        <div {...slot('toolbar', 'eui-print-hide flex flex-wrap items-center gap-3')}>
          <Button type="primary" icon={<Printer />} onClick={() => printSheet(sheetRef.current, { onBeforePrint, onAfterPrint })}>
            {locale.print}
          </Button>
          {toolbarExtra}
          <span className="text-sm text-ink/65 dark:text-ink-dark/65">{locale.hint}</span>
        </div>
      )}
      <div className="overflow-x-auto pb-2">
        {/* paper stays white with dark text in both themes, like the printed page; eui-light keeps the components inside light too */}
        <article
          ref={sheetRef}
          {...slot('page', 'eui-print eui-light mx-auto rounded-sm bg-white text-[12px] leading-relaxed text-neutral-900 shadow-md ring-1 ring-black/5', {
            width: `${w}mm`,
            minHeight: `${h}mm`,
            padding: margin,
            colorScheme: 'light',
          })}
        >
          <header {...slot('header', 'flex items-start justify-between gap-6 border-b-2 border-neutral-800 pb-4')}>
            <div {...slot('company', 'flex min-w-0 items-start gap-3')}>
              {logo}
              <div className="min-w-0">
                {company.name && <div className="text-[15px] font-bold">{company.name}</div>}
                {company.address && <div className="whitespace-pre-line text-neutral-600">{company.address}</div>}
                {company.contact && <div className="text-neutral-600">{company.contact}</div>}
              </div>
            </div>
            <div {...slot('meta', 'shrink-0 text-right')}>
              {title && <div className="text-[17px] font-bold tracking-wide">{title}</div>}
              {number && <div className="font-semibold">{number}</div>}
              {meta.length > 0 && (
                <dl className="mt-1 grid grid-cols-[auto_auto] justify-end gap-x-3 text-[11px]">
                  {meta.map((m, i) => (
                    <div key={m.key ?? i} className="contents">
                      <dt className="text-neutral-500">{m.label}</dt>
                      <dd className="font-medium">{m.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </header>
          <div {...slot('body', 'pt-5')}>{children}</div>
          <Signatures items={signatures} locale={locale} slot={slot} />
          {footer && <footer {...slot('footer', 'mt-8 border-t border-neutral-300 pt-2 text-[10px] text-neutral-500')}>{footer}</footer>}
        </article>
      </div>
    </div>
  );
}

/**
 * A table styled for paper: thin borders, header repeated on every printed page, rows kept whole.
 * columns: [{ key, title, align?, width?, render?(value, row, index) }]; summary: rows for the foot.
 * classNames / styles: root, header-row, header-cell, row, cell, summary (data-slot="print-table-<part>");
 * presets: <ConfigProvider components={{ 'PrintLayout.Table': {...} }}>.
 */
function PrintTable(props: PrintLayoutTableProps) {
  const { columns = [], data = [], summary = [], className, style, classNames, styles, ...rest } = useComponentProps('PrintLayout.Table', props);
  const slot = slots('print-table', { className, style, classNames, styles });
  // part classes once per render, not per cell
  const cellBase = 'border border-neutral-300 px-2 py-1.5';
  const head = { left: slot.cls('header-cell', cx(cellBase, 'font-semibold text-left')), right: slot.cls('header-cell', cx(cellBase, 'font-semibold text-right')), center: slot.cls('header-cell', cx(cellBase, 'font-semibold text-center')) };
  const cell = {
    left: slot.cls('cell', cx(cellBase, 'align-top text-left')),
    right: slot.cls('cell', cx(cellBase, 'align-top text-right tabular-nums')),
    center: slot.cls('cell', cx(cellBase, 'align-top text-center')),
  };
  const key = (a: PrintLayoutTableColumn['align']) => (a === 'right' || a === 'center' ? a : 'left');
  const headStyle = styles?.['header-cell'];
  const cellStyle = styles?.cell;
  const rowProps = slot('row');
  return (
    <table {...rest} {...slot('root', 'w-full border-collapse text-[11px]')}>
      <thead>
        <tr {...slot('header-row', 'bg-neutral-100')}>
          {columns.map((c) => (
            <th key={c.key} data-slot="print-table-header-cell" className={head[key(c.align)]} style={c.width || headStyle ? { ...(c.width ? { width: c.width } : null), ...headStyle } : undefined}>
              {c.title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((row, i) => (
          <tr key={row.key ?? i} {...rowProps}>
            {columns.map((c) => (
              <td key={c.key} data-slot="print-table-cell" className={cell[key(c.align)]} style={cellStyle}>
                {/* without render a cell shows its value as is (text or a number) */}
                {c.render ? c.render(row[c.key], row, i) : (row[c.key] as ReactNode)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
      {summary.length > 0 && (
        <tfoot>
          {summary.map((s, i) => (
            <tr key={i} {...slot('summary', s.strong ? 'font-bold' : '')}>

              <td colSpan={columns.length - 1} className="border border-neutral-300 px-2 py-1.5 text-right">
                {s.label}
              </td>
              <td className="border border-neutral-300 px-2 py-1.5 text-right tabular-nums">{s.value}</td>
            </tr>
          ))}
        </tfoot>
      )}
    </table>
  );
}

PrintLayout.Table = PrintTable;
PrintLayout.print = printSheet;
