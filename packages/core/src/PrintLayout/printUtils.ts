/*
 * Print CSS for PrintLayout, kept free of React so tests/core/purchasing.test.js can run it.
 */

/** Text as a CSS string literal: quotes and backslashes escaped, line breaks removed. */
export const cssString = (text: unknown): string => `"${String(text ?? '').replace(/[\\"]/g, '\\$&').replace(/[\r\n]+/g, ' ')}"`;

/** Page size names to @page size values. */
export const PAGE_SIZES: Record<string, string> = { A3: 'A3', A4: 'A4', A5: 'A5', Letter: 'letter', Legal: 'legal' };

/** Sheet size on screen in mm: [width, height]. */
export function sheetSize(size = 'A4', orientation = 'portrait'): [number, number] {
  const sizes: Record<string, [number, number]> = { A3: [297, 420], A4: [210, 297], A5: [148, 210], Letter: [215.9, 279.4], Legal: [215.9, 355.6] };
  const mm = sizes[size] ?? [210, 297];
  return orientation === 'landscape' ? [mm[1], mm[0]] : mm;
}

/** Millimetres to CSS pixels (96 px per inch). */
export const mmToPx = (mm: number): number => (mm * 96) / 25.4;

/**
 * Scale that fits a sheet of `sheetWidthMm` into `availablePx` on screen: 1 when it fits, smaller when it does not.
 * 1 for an unknown or zero width (nothing measured yet).
 */
export function fitScale(availablePx: number, sheetWidthMm: number): number {
  const sheet = mmToPx(sheetWidthMm);
  if (!(availablePx > 0) || !(sheet > 0)) return 1;
  return Math.min(1, Math.floor((availablePx / sheet) * 1000) / 1000);
}

export interface PrintPageOptions {
  size?: string;
  orientation?: string;
  margin?: string;
  pageText?: (page: string, pages: string) => string[];
  footerNote?: string;
}

/**
 * The @page rule of one sheet: size, orientation, margins, "Page x of y" (and an optional left note) in the margin.
 * `name` makes it a named page (`@page name { ... }`) that a sheet picks with `page: name`.
 * It is not part of the stylesheet a PrintLayout renders: printing adds it only for the sheet being printed, so two
 * sheets on one page (A4 and A5) do not overwrite each other's paper.
 */
export function pageCss({ size = 'A4', orientation = 'portrait', margin = '14mm', pageText = (p, n) => ['Page ', p, ' of ', n], footerNote }: PrintPageOptions = {}, name = ''): string {
  const parts = pageText('counter(page)', 'counter(pages)')
    .map((p) => (p === 'counter(page)' || p === 'counter(pages)' ? p : cssString(p)))
    .join(' ');
  const left = footerNote ? `@bottom-left { content: ${cssString(footerNote)}; font-size: 8pt; color: #555; }` : '';
  return `@page ${name ? `${name} ` : ''}{ size: ${PAGE_SIZES[size] ?? size} ${orientation}; margin: ${margin};
    @bottom-right { content: ${parts}; font-size: 8pt; color: #555; }
    ${left}
  }`;
}

/**
 * The print rules:
 * - the sheet's @page (see pageCss), unless `page: false`
 * - while printing (html.eui-print-mode) only the copies of sheets in .eui-print-portal (a direct child of <body>)
 *   are shown, without the screen frame (shadow, ring); everything else is display: none, so the sheet starts at
 *   the top of the first page whatever the page layout around it. Borders set on the page part stay.
 * - .eui-print-hide hides anything inside a sheet from paper (toolbars, hints)
 * - a table foot (summary rows) prints once after the last row, not at the bottom of every page
 * - signature boxes stay whole and do not start a page on their own
 * - the portal stays hidden on screen
 */
export function printCss({ page = true, ...options }: PrintPageOptions & { page?: boolean } = {}): string {
  return `.eui-print-portal { display: none; }
@media print {
  ${page ? pageCss(options) : ''}
  html.eui-print-mode, html.eui-print-mode body { background: #fff !important; height: auto !important; overflow: visible !important; }
  html.eui-print-mode body > *:not(.eui-print-portal) { display: none !important; }
  html.eui-print-mode .eui-print-portal { display: block !important; }
  .eui-print-portal .eui-print { width: auto !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important;
    box-shadow: none !important; zoom: 1 !important; }
  .eui-print-portal .eui-print + .eui-print { break-before: page; }
  .eui-print-hide { display: none !important; }
  .eui-print-avoid-break { break-inside: avoid; }
  .eui-print-keep-with-previous { break-before: avoid; }
  .eui-print thead { display: table-header-group; }
  .eui-print tfoot { display: table-row-group; }
  .eui-print tfoot tr { break-before: avoid; }
  .eui-print tr { break-inside: avoid; }
  .eui-print { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}`;
}

/** Attribute on a sheet that holds its unnamed @page rule (pageCss), read when the sheet is printed. */
export const PAGE_ATTR = 'data-eui-print-page';

/**
 * The @page rules for printing sheets, from their unnamed rules (PAGE_ATTR values; empty means the A4 default): the first rule as is, and when
 * there are several, one named page per sheet (`names[i]`, picked by that sheet's copy with `page: names[i]`).
 * Browsers without named pages print every sheet on the first sheet's paper.
 */
export function sheetsPageCss(rules: string[], names: string[] = []): string {
  if (!rules.length) return '';
  const list = rules.map((r) => r || pageCss());
  const out = [list[0]];
  if (list.length > 1 && names.length >= list.length) list.forEach((r, i) => out.push(r.replace(/^@page\s*\{/, `@page ${names[i]} {`)));
  return `@media print {\n  ${out.join('\n  ')}\n}`;
}
