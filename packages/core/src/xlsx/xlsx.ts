/*
 * .xlsx write and read without dependencies (SpreadsheetML in a ZIP, see zip.js).
 *
 * Write: writeXlsx([{ name, rows, columns?, header?, freezeHeader?, freeze?, merges?, rowHeights?, page? }]) -> Promise<Uint8Array>
 *   rows: arrays of cell values (string, number, boolean, Date, null); with `header` the first row is bold.
 *   A cell can also be { value?, formula?, style? }: a formula ('SUM(C2:C9)') and a look (bold, colors,
 *   alignment, border, number format).
 *   columns: [{ width?, numFmt? }] per column, e.g. { width: 18, numFmt: '#,##0' }.
 *   charts: [{ from, to, xml }] native charts over the cells (xml from xlsxChart.ts).
 * Read: readXlsx(bytes, { sheet?, maxRows?, maxCols?, ... }) -> Promise<{ sheetNames, sheet, rows }>
 *   rows: arrays of values; numbers stay numbers, cells formatted as dates become Date objects.
 *   Files past the size limits throw a readable Error instead of filling the memory.
 */
import { unzip, utf8, zip } from './zip.ts';

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PKG = 'http://schemas.openxmlformats.org/package/2006/relationships';
const CHART = 'http://schemas.openxmlformats.org/drawingml/2006/chart';

export type CellValue = string | number | boolean | Date | null | undefined;

/** The look of one written cell. Colors are '#RRGGBB'. */
export interface XlsxCellStyle {
  bold?: boolean;
  italic?: boolean;
  /** Text color. */
  color?: string;
  /** Background color. */
  fill?: string;
  /** Font size in points. @default 11 */
  size?: number;
  align?: 'left' | 'center' | 'right';
  valign?: 'top' | 'center' | 'bottom';
  wrap?: boolean;
  /** Indent level (about 3 characters each). */
  indent?: number;
  /** Text angle: 90 = upright, read from the bottom. */
  rotate?: number;
  /** A thin border on all sides. */
  border?: boolean;
  /** Number format, e.g. '0.000' or '#,##0'; wins over the column's. */
  numFmt?: string;
}

/** A cell with a formula and / or a look. `value` is what shows until the spreadsheet recalculates. */
export interface XlsxCell {
  value?: CellValue;
  /** A formula without the leading '=', e.g. 'SUM(F5:F20)'. */
  formula?: string;
  style?: XlsxCellStyle;
}

/** Page size and orientation for printing the sheet. */
export interface XlsxPage {
  paper?: 'A3' | 'A4' | 'A5' | 'Letter' | 'Legal';
  orientation?: 'portrait' | 'landscape';
  /** Shrink to one page wide (as many pages tall as needed). */
  fitToWidth?: boolean;
}

/** One sheet to write. */
export interface XlsxSheet {
  name?: string;
  /** Arrays of cell values, or cells with a formula / look. */
  rows: (CellValue | XlsxCell)[][];
  /** Per column, e.g. { width: 18, numFmt: '#,##0' }. */
  columns?: Array<{ width?: number; numFmt?: string } | null | undefined>;
  /** The first row is bold. */
  header?: boolean;
  /** The first row stays visible while scrolling. */
  freezeHeader?: boolean;
  /** Rows on top and columns on the left that stay in view (instead of freezeHeader). */
  freeze?: { rows?: number; cols?: number };
  /** Merged ranges, e.g. ['A1:F1']. */
  merges?: string[];
  /** Row heights in points by row index (0 = the first row). */
  rowHeights?: (number | null | undefined)[];
  page?: XlsxPage;
  /**
   * Charts on the sheet: chart XML (e.g. from xlsxChart()) placed over the cells from `from` to `to`
   * ([column, row], 0-based). References without a sheet name in it point at this sheet.
   */
  charts?: { from: [number, number]; to: [number, number]; xml: string }[];
}

const PAPER: Record<NonNullable<XlsxPage['paper']>, number> = { Letter: 1, Legal: 5, A3: 8, A4: 9, A5: 11 };
const isCell = (v: unknown): v is XlsxCell => typeof v === 'object' && v !== null && !(v instanceof Date);
/** NaN, ±Infinity and invalid Dates are written as empty cells. */
const isBad = (v: unknown): boolean => (typeof v === 'number' && !Number.isFinite(v)) || (v instanceof Date && Number.isNaN(v.getTime()));
/** The most characters a cell holds. */
const MAX_TEXT = 32767;
/**
 * Cell text as written: at most 32,767 characters, and text that looks like an _xHHHH_ escape kept literal
 * (its "_" written as _x005F_).
 */
const cellText = (v: unknown): string => {
  let s = String(v);
  if (s.length > MAX_TEXT) s = s.slice(0, /[\uD800-\uDBFF]/.test(s[MAX_TEXT - 1]) ? MAX_TEXT - 1 : MAX_TEXT);
  return s.replace(/_(?=x[0-9A-Fa-f]{4}_)/g, '_x005F_');
};
/** A chart reference to the sheet it is on (filled in by writeXlsx with the sheet's final name). */
export const THIS_SHEET = '\u0001';
const argb = (hex: string): string => `FF${hex.replace('#', '').toUpperCase().padStart(6, '0').slice(-6)}`;

/**
 * Text safe inside XML: escaped, without the control characters XML 1.0 forbids.
 */
export const escapeXml = (s: unknown): string =>
  String(s)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, '')
    .replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c as '&' | '<' | '>' | '"']);

/**
 * Column letters of a 0-based index: 0 -> A, 25 -> Z, 26 -> AA.
 */
export function colName(i: number): string {
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

/** Rows and columns a spreadsheet can hold (the last column is XFD). */
export const MAX_SHEET_ROWS = 1048576;
export const MAX_SHEET_COLS = 16384;

/**
 * 0-based column index of a cell reference ("C7" -> 2).
 * Returns -1 for a reference past the last column (XFD) or with more than 3 letters.
 */
export function colIndex(ref: string): number {
  const letters = /^[A-Z]+/.exec(ref)?.[0] ?? 'A';
  if (letters.length > 3) return -1;
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n > MAX_SHEET_COLS ? -1 : n - 1;
}

const EPOCH = Date.UTC(1899, 11, 30);
/**
 * Spreadsheet date serial of a Date, from its local date and time (what the user sees).
 */
export const toSerial = (d: Date): number =>
  (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds()) - EPOCH) / 86400000;
/**
 * Local Date of a spreadsheet date serial.
 */
export function fromSerial(serial: number): Date {
  const utc = new Date(EPOCH + Math.round(serial * 86400000));
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate(), utc.getUTCHours(), utc.getUTCMinutes(), utc.getUTCSeconds());
}

const BUILTIN_DATE_FORMATS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 45, 46, 47]);
/**
 * Whether a number format code shows a date or time (ignores quoted text and [colors]).
 */
export const isDateFormat = (code: unknown): boolean => /[dmyhs]/i.test(String(code).replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''));

/**
 * The .xlsx file of one or more sheets.
 */
export async function writeXlsx(sheets: XlsxSheet[], options: { compress?: boolean } = {}): Promise<Uint8Array<ArrayBuffer>> {
  const strings: string[] = [];
  const stringIndex = new Map<string, number>();
  const sst = (s: string) => {
    let i = stringIndex.get(s);
    if (i === undefined) {
      i = strings.length;
      strings.push(s);
      stringIndex.set(s, i);
    }
    return i;
  };

  // styles: 0 normal, 1 bold header, 2 date; then one per look in use
  const fmtIds = new Map<string, number>(); // format code -> numFmtId (164+)
  const xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>', '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>'];
  const xfIndex = new Map<string, number>(); // xf xml -> index
  const fonts = ['<font><sz val="11"/><name val="Calibri"/></font>', '<font><b/><sz val="11"/><name val="Calibri"/></font>'];
  const fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
  const borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>'];
  const indexIn = (list: string[], xml: string) => {
    const i = list.indexOf(xml);
    return i >= 0 ? i : list.push(xml) - 1;
  };
  const xfOf = (st: XlsxCellStyle): number => {
    let numFmtId = 0;
    if (st.numFmt) {
      if (!fmtIds.has(st.numFmt)) fmtIds.set(st.numFmt, 164 + fmtIds.size);
      numFmtId = fmtIds.get(st.numFmt)!;
    }
    const fontId =
      st.italic || st.color || st.size
        ? indexIn(
            fonts,
            `<font>${st.bold ? '<b/>' : ''}${st.italic ? '<i/>' : ''}<sz val="${st.size ?? 11}"/>${st.color ? `<color rgb="${argb(st.color)}"/>` : ''}<name val="Calibri"/></font>`
          )
        : st.bold
          ? 1
          : 0;
    const fillId = st.fill ? indexIn(fills, `<fill><patternFill patternType="solid"><fgColor rgb="${argb(st.fill)}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
    const side = (k: string) => `<${k} style="thin"><color rgb="FFBFBFBF"/></${k}>`;
    const borderId = st.border ? indexIn(borders, `<border>${side('left')}${side('right')}${side('top')}${side('bottom')}<diagonal/></border>`) : 0;
    const al = [
      st.align && `horizontal="${st.align}"`,
      st.valign && `vertical="${st.valign}"`,
      st.wrap && 'wrapText="1"',
      st.indent && `indent="${Math.round(st.indent)}"`,
      st.rotate && `textRotation="${Math.round(st.rotate)}"`,
    ].filter(Boolean);
    const applies = [numFmtId && 'applyNumberFormat="1"', fontId && 'applyFont="1"', fillId && 'applyFill="1"', borderId && 'applyBorder="1"', al.length && 'applyAlignment="1"']
      .filter(Boolean)
      .join(' ');
    const head = `<xf numFmtId="${numFmtId}" fontId="${fontId}" fillId="${fillId}" borderId="${borderId}" xfId="0"${applies ? ` ${applies}` : ''}`;
    const xml = al.length ? `${head}><alignment ${al.join(' ')}/></xf>` : `${head}/>`;
    if (xml === xfs[0]) return 0;
    if (xml === xfs[1]) return 1;
    let i = xfIndex.get(xml);
    if (i === undefined) {
      i = xfs.length;
      xfs.push(xml);
      xfIndex.set(xml, i);
    }
    return i;
  };
  const styleOf = (code: string): number => xfOf({ numFmt: code });
  const dateStyle = styleOf('yyyy-mm-dd');

  // sheet names: no [ ] : * ? / \, no apostrophe at either end, at most 31 characters, unique (any case), not "History"
  const taken = new Set(['history']);
  const extra: { name: string; data: string }[] = [];
  const types: string[] = [];
  const relsXml = (list: string[][]) =>
    `${XML}<Relationships xmlns="${PKG}">${list.map(([type, target], k) => `<Relationship Id="rId${k + 1}" Type="${REL}/${type}" Target="${target}"/>`).join('')}</Relationships>`;
  let chartNo = 0;
  let drawingNo = 0;
  const used = sheets.map((sheet, si) => {
    const clean = (s: string) => s.slice(0, 31).replace(/^'+|'+$/g, '');
    const given = clean(String(sheet.name ?? '').replace(/[[\]:*?/\\]/g, ' '));
    const base = given.trim() ? given : `Sheet${si + 1}`;
    let name = base;
    for (let k = 2; taken.has(name.toLowerCase()); k++) name = `${clean(base.slice(0, 31 - ` (${k})`.length))} (${k})`;
    taken.add(name.toLowerCase());
    const colStyles = (sheet.columns ?? []).map((c) => (c?.numFmt ? styleOf(c.numFmt) : 0));
    const rowsXml: string[] = [];
    sheet.rows.forEach((row, ri) => {
      const bold = sheet.header && ri === 0;
      const cells: string[] = [];
      row.forEach((raw, ci) => {
        const ref = `${colName(ci)}${ri + 1}`;
        if (isCell(raw)) {
          // a cell with a look and / or a formula
          const st = { ...(bold ? { bold: true } : {}), ...raw.style };
          if (!st.numFmt && sheet.columns?.[ci]?.numFmt && (typeof raw.value === 'number' || raw.formula)) st.numFmt = sheet.columns[ci]!.numFmt;
          if (!st.numFmt && raw.value instanceof Date) st.numFmt = 'yyyy-mm-dd';
          const s = Object.keys(st).length ? xfOf(st) : 0;
          const sAttr = s ? ` s="${s}"` : '';
          const v = isBad(raw.value) ? null : raw.value;
          const f = raw.formula ? `<f>${escapeXml(raw.formula.replace(/^=/, ''))}</f>` : '';
          if (typeof v === 'number' && Number.isFinite(v)) cells.push(`<c r="${ref}"${sAttr}>${f}<v>${v}</v></c>`);
          else if (typeof v === 'boolean') cells.push(`<c r="${ref}" t="b"${sAttr}>${f}<v>${v ? 1 : 0}</v></c>`);
          else if (v instanceof Date && !Number.isNaN(v.getTime())) cells.push(`<c r="${ref}"${sAttr}>${f}<v>${toSerial(v)}</v></c>`);
          else if (v !== null && v !== undefined && v !== '')
            cells.push(f ? `<c r="${ref}" t="str"${sAttr}>${f}<v>${escapeXml(cellText(v))}</v></c>` : `<c r="${ref}" t="s"${sAttr}><v>${sst(cellText(v))}</v></c>`);
          else if (f || s) cells.push(`<c r="${ref}"${sAttr}>${f}</c>`);
          return;
        }
        const v = raw;
        if (v === null || v === undefined || v === '' || isBad(v)) return;
        if (typeof v === 'number' && Number.isFinite(v)) {
          const s = bold ? 1 : colStyles[ci] || 0;
          cells.push(`<c r="${ref}"${s ? ` s="${s}"` : ''}><v>${v}</v></c>`);
        } else if (typeof v === 'boolean') {
          cells.push(`<c r="${ref}" t="b"${bold ? ' s="1"' : ''}><v>${v ? 1 : 0}</v></c>`);
        } else if (v instanceof Date && !Number.isNaN(v.getTime())) {
          const s = colStyles[ci] || dateStyle;
          cells.push(`<c r="${ref}" s="${s}"><v>${toSerial(v)}</v></c>`);
        } else {
          cells.push(`<c r="${ref}" t="s"${bold ? ' s="1"' : ''}><v>${sst(cellText(v))}</v></c>`);
        }
      });
      const ht = sheet.rowHeights?.[ri];
      rowsXml.push(`<row r="${ri + 1}"${ht ? ` ht="${ht}" customHeight="1"` : ''}>${cells.join('')}</row>`);
    });
    const width = Math.max(1, ...sheet.rows.map((r) => r.length));
    const cols = (sheet.columns ?? [])
      .map((c, i) => (c?.width ? `<col min="${i + 1}" max="${i + 1}" width="${c.width}" customWidth="1"/>` : ''))
      .join('');
    const fr = sheet.freeze ?? (sheet.header && sheet.freezeHeader !== false ? { rows: 1 } : null);
    const fy = Math.max(0, Math.trunc(fr?.rows ?? 0));
    const fx = Math.max(0, Math.trunc(fr?.cols ?? 0));
    const freeze =
      fy || fx
        ? `<sheetViews><sheetView workbookViewId="0"><pane${fx ? ` xSplit="${fx}"` : ''}${fy ? ` ySplit="${fy}"` : ''} topLeftCell="${colName(fx)}${fy + 1}" activePane="${
            fx && fy ? 'bottomRight' : fy ? 'bottomLeft' : 'topRight'
          }" state="frozen"/></sheetView></sheetViews>`
        : '';
    const merges = (sheet.merges ?? []).filter((m) => /^[A-Z]+\d+:[A-Z]+\d+$/.test(m));
    const page = sheet.page;
    let drawing = '';
    if (sheet.charts?.length) {
      const d = ++drawingNo;
      const sheetRef = escapeXml(`'${name.replace(/'/g, "''")}'`);
      const at = (tag: string, [c, r]: [number, number]) => `<xdr:${tag}><xdr:col>${c}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${r}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:${tag}>`;
      const anchors = sheet.charts.map((ch, k) => {
        const no = chartNo + k + 1;
        extra.push({ name: `xl/charts/chart${no}.xml`, data: ch.xml.split(THIS_SHEET).join(sheetRef) });
        types.push(`<Override PartName="/xl/charts/chart${no}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`);
        return (
          `<xdr:twoCellAnchor>${at('from', ch.from)}${at('to', ch.to)}<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${k + 2}" name="Chart ${k + 1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>` +
          `<xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${CHART}"><c:chart xmlns:c="${CHART}" r:id="rId${k + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`
        );
      });
      const charts = sheet.charts.map(() => ['chart', `../charts/chart${++chartNo}.xml`]);
      extra.push(
        { name: `xl/worksheets/_rels/sheet${si + 1}.xml.rels`, data: relsXml([['drawing', `../drawings/drawing${d}.xml`]]) },
        {
          name: `xl/drawings/drawing${d}.xml`,
          data: `${XML}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${REL}">${anchors.join('')}</xdr:wsDr>`,
        },
        { name: `xl/drawings/_rels/drawing${d}.xml.rels`, data: relsXml(charts) }
      );
      types.push(`<Override PartName="/xl/drawings/drawing${d}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`);
      drawing = '<drawing r:id="rId1"/>';
    }
    const xml =
      `${XML}<worksheet xmlns="${NS}" xmlns:r="${REL}">` +
      (page?.fitToWidth ? '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' : '') +
      `<dimension ref="A1:${colName(width - 1)}${Math.max(1, sheet.rows.length)}"/>` +
      freeze +
      (cols ? `<cols>${cols}</cols>` : '') +
      `<sheetData>${rowsXml.join('')}</sheetData>` +
      (merges.length ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : '') +
      (page
        ? '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>' +
          `<pageSetup${page.paper ? ` paperSize="${PAPER[page.paper]}"` : ''}${page.orientation ? ` orientation="${page.orientation}"` : ''}${
            page.fitToWidth ? ' fitToWidth="1" fitToHeight="0"' : ''
          }/>`
        : '') +
      drawing +
      '</worksheet>';
    return { name, xml };
  });

  const numFmts = [...fmtIds].map(([code, id]) => `<numFmt numFmtId="${id}" formatCode="${escapeXml(code)}"/>`).join('');
  const styles =
    `${XML}<styleSheet xmlns="${NS}">` +
    (numFmts ? `<numFmts count="${fmtIds.size}">${numFmts}</numFmts>` : '') +
    `<fonts count="${fonts.length}">${fonts.join('')}</fonts>` +
    `<fills count="${fills.length}">${fills.join('')}</fills>` +
    `<borders count="${borders.length}">${borders.join('')}</borders>` +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    `<cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs>` +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  const sharedStrings =
    `${XML}<sst xmlns="${NS}" count="${strings.length}" uniqueCount="${strings.length}">` +
    strings.map((s) => `<si><t xml:space="preserve">${escapeXml(s)}</t></si>`).join('') +
    '</sst>';

  const workbook =
    `${XML}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets>` +
    used.map((s, i) => `<sheet name="${escapeXml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
    '</sheets></workbook>';
  const n = used.length;
  const workbookRels =
    `${XML}<Relationships xmlns="${PKG}">` +
    used.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') +
    `<Relationship Id="rId${n + 1}" Type="${REL}/styles" Target="styles.xml"/>` +
    `<Relationship Id="rId${n + 2}" Type="${REL}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`;
  const contentTypes =
    `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    used.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>' +
    types.join('') +
    '</Types>';
  const rootRels = relsXml([['officeDocument', 'xl/workbook.xml']]);

  return zip(
    [
      { name: '[Content_Types].xml', data: contentTypes },
      { name: '_rels/.rels', data: rootRels },
      { name: 'xl/workbook.xml', data: workbook },
      { name: 'xl/_rels/workbook.xml.rels', data: workbookRels },
      { name: 'xl/styles.xml', data: styles },
      { name: 'xl/sharedStrings.xml', data: sharedStrings },
      ...used.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: s.xml })),
      ...extra,
    ],
    options
  );
}

// ---------- reading ----------

const unescapeXml = (s: string): string =>
  s
    .replace(/&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot|apos);/gi, (m, e: string) => {
      const named = ({ lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" } as Record<string, string>)[e.toLowerCase()];
      if (named) return named;
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return code <= 0x10ffff ? String.fromCodePoint(code) : '�';
    })
    // _xHHHH_ escapes for characters XML cannot hold (e.g. carriage returns)
    .replace(/_x([0-9A-F]{4})_/gi, (_, h: string) => String.fromCharCode(parseInt(h, 16)));

/*
 * Forward-only XML scanning with indexOf: every search starts where the last one ended, and an element
 * whose end is missing stops the scan (nothing after it could be closed either), so broken or hostile
 * input takes linear time instead of the quadratic time of lazy "open ... close" regular expressions.
 */

/** Whether the character after `<tag` ends the tag name ('>', '/', or white space). */
const endsName = (code: number) => code === 62 || code === 47 || code === 32 || code === 9 || code === 10 || code === 13;

/**
 * Elements `<tag ...>body</tag>` (or `<tag .../>`, body '') in xml, in order; nested elements of the
 * same name are not supported (SpreadsheetML has none where this is used).
 * @param startOnly Only the start tags (body is always '').
 */
function* elements(xml: string, tag: string, startOnly = false): Generator<{ attrs: string; body: string }> {
  const open = `<${tag}`;
  const close = `</${tag}>`;
  let i = 0;
  for (;;) {
    i = xml.indexOf(open, i);
    if (i < 0) return;
    const nameEnd = i + open.length;
    if (!endsName(xml.charCodeAt(nameEnd))) {
      i = nameEnd;
      continue;
    }
    const gt = xml.indexOf('>', nameEnd);
    if (gt < 0) return; // unterminated start tag
    const selfClosing = xml.charCodeAt(gt - 1) === 47;
    const attrs = xml.slice(nameEnd, selfClosing ? gt - 1 : gt);
    if (selfClosing || startOnly) {
      yield { attrs, body: '' };
      i = gt + 1;
      continue;
    }
    const end = xml.indexOf(close, gt + 1);
    if (end < 0) return; // unterminated element: best effort, keep what came before
    yield { attrs, body: xml.slice(gt + 1, end) };
    i = end + close.length;
  }
}

/** Body of the first `<tag>` element, or undefined. */
const firstBody = (xml: string, tag: string): string | undefined => {
  for (const el of elements(xml, tag)) return el.body;
  return undefined;
};

/** Attributes of a start tag's attribute text, namespace prefixes dropped. */
const attrs = (s: string): Record<string, string | undefined> => {
  const out: Record<string, string | undefined> = Object.create(null);
  let i = 0;
  for (;;) {
    const eq = s.indexOf('="', i);
    if (eq < 0) break;
    let k = eq;
    while (k > i && /[\w:]/.test(s[k - 1])) k--;
    const end = s.indexOf('"', eq + 2);
    if (end < 0) break;
    if (k < eq) out[s.slice(k, eq).replace(/^.*:/, '')] = unescapeXml(s.slice(eq + 2, end));
    i = end + 1;
  }
  return out;
};

/** xml without its `<tag>...</tag>` elements (an unterminated one cuts off the rest). */
const without = (xml: string, tag: string): string => {
  const open = `<${tag}`;
  const close = `</${tag}>`;
  let out = '';
  let i = 0;
  for (;;) {
    let at = xml.indexOf(open, i);
    while (at >= 0 && !endsName(xml.charCodeAt(at + open.length))) at = xml.indexOf(open, at + open.length);
    if (at < 0) return out + xml.slice(i);
    out += xml.slice(i, at);
    const gt = xml.indexOf('>', at);
    if (gt < 0) return out;
    if (xml.charCodeAt(gt - 1) === 47) {
      i = gt + 1;
      continue;
    }
    const end = xml.indexOf(close, gt + 1);
    if (end < 0) return out;
    i = end + close.length;
  }
};

/** Text of every <t> in an element (rich-text runs joined), phonetic hints left out. */
const textOf = (xml: string): string => {
  let s = '';
  for (const t of elements(without(xml, 'rPh'), 't')) s += unescapeXml(t.body);
  return s;
};

/** A local Date of an ISO date / time ('2026-01-05', '2026-01-05T08:30:00'), else the text. */
const isoDate = (s: string): Date | string => {
  const m = /^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d)(?:\.(\d+))?)?)?/.exec(s);
  if (!m) return s;
  const [, y, mo, d, h = 0, mi = 0, sec = 0, frac = '0'] = m;
  const date = new Date(+y, +mo - 1, +d, +h, +mi, +sec, Math.round(Number(`0.${frac}`) * 1000));
  return Number.isNaN(date.getTime()) ? s : date;
};

/** Options for readXlsx. */
export interface ReadXlsxOptions {
  /** Sheet name or 0-based index (default the first). */
  sheet?: string | number;
  /** Most rows to read (default 100,000; never more than 1,048,576). A sheet past it throws "Too many rows". */
  maxRows?: number;
  /** Most columns to read (default 1,000; never more than 16,384). A sheet past it throws "Too many columns". */
  maxCols?: number;
  /** Most cells in the result, empty ones between filled cells included (default 10,000,000). */
  maxCells?: number;
  /** Largest unpacked size of one file inside the .xlsx (default 50 MB). */
  maxEntryBytes?: number;
  /** Largest unpacked size of the files read together (default 200 MB). */
  maxTotalBytes?: number;
}

/** A cell value read from a sheet. */
export type ReadCellValue = string | number | boolean | Date | null;

/**
 * Rows of one sheet of an .xlsx file. Throws a readable Error for files that are broken or too large
 * (see the limits in the options); only the workbook, its relationships, shared strings, styles and the
 * chosen sheet are unpacked.
 */
export async function readXlsx(
  input: ArrayBuffer | Uint8Array<ArrayBuffer>,
  { sheet, maxRows = 100000, maxCols = 1000, maxCells = 10000000, maxEntryBytes, maxTotalBytes }: ReadXlsxOptions = {},
): Promise<{ sheetNames: string[]; sheet: string; rows: ReadCellValue[][] }> {
  const rowLimit = Math.min(maxRows, MAX_SHEET_ROWS);
  const colLimit = Math.min(maxCols, MAX_SHEET_COLS);
  const limits = { maxEntryBytes, maxTotalBytes };
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const BOOK = 'xl/workbook.xml';
  const RELS = 'xl/_rels/workbook.xml.rels';
  const book = await unzip(bytes, { ...limits, only: (n) => n === BOOK || n === RELS });
  const bookText = (name: string) => (book.has(name) ? utf8(book.get(name)!) : '');

  const workbook = bookText(BOOK);
  // a sheet without a name (a broken or hand-made file) is called Sheet1, Sheet2, ... by its position
  const sheets = [...elements(workbook, 'sheet', true)].map((el, i) => {
    const a = attrs(el.attrs);
    return { id: a.id, name: a.name ?? `Sheet${i + 1}` };
  });
  const rels = Object.fromEntries([...elements(bookText(RELS), 'Relationship', true)].map((el) => attrs(el.attrs)).map((r) => [r.Id, r.Target]));
  if (!sheets.length) throw new Error('No sheets in this workbook');

  const pick = typeof sheet === 'number' ? sheets[sheet] : sheet !== undefined ? sheets.find((s) => s.name === sheet) : sheets[0];
  if (!pick) throw new Error(`Sheet "${sheet}" not found`);
  let target = (Object.hasOwn(rels, pick.id!) ? rels[pick.id!] : undefined) ?? 'worksheets/sheet1.xml';
  target = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`;

  const parts = new Set(['xl/sharedStrings.xml', 'xl/styles.xml', target]);
  const files = await unzip(bytes, { ...limits, only: (n) => parts.has(n) });
  const text = (name: string) => (files.has(name) ? utf8(files.get(name)!) : '');

  const shared = [...elements(text('xl/sharedStrings.xml'), 'si')].map((el) => textOf(el.body));

  // styles whose number format shows a date
  const stylesXml = text('xl/styles.xml');
  const custom = Object.fromEntries([...elements(stylesXml, 'numFmt', true)].map((el) => attrs(el.attrs)).map((a) => [Number(a.numFmtId), a.formatCode]));
  const cellXfs = firstBody(stylesXml, 'cellXfs') ?? '';
  const dateStyles = [...elements(cellXfs, 'xf', true)].map((el) => {
    const id = Number(attrs(el.attrs).numFmtId ?? 0);
    return BUILTIN_DATE_FORMATS.has(id) || (custom[id] !== undefined && isDateFormat(custom[id]));
  });

  const tooManyRows = (n: number) => new Error(`Too many rows: row ${n} is past the limit of ${rowLimit} rows`);
  const tooManyCols = (ref: string) => new Error(`Too many columns: cell ${ref} is past the limit of ${colLimit} columns`);
  const rows: ReadCellValue[][] = [];
  let cells = 0;
  const sheetXml = text(target);
  for (const rm of elements(sheetXml, 'row')) {
    const ra = attrs(rm.attrs);
    const declared = ra.r === undefined ? NaN : Number(ra.r);
    const r = Number.isInteger(declared) && declared >= 1 ? declared - 1 : rows.length;
    if (r >= rowLimit) throw tooManyRows(r + 1);
    const row: ReadCellValue[] = [];
    let next = 0;
    for (const cm of elements(rm.body, 'c')) {
      const a = attrs(cm.attrs);
      const ci = a.r ? colIndex(a.r) : next;
      if (ci < 0 || ci >= colLimit) throw tooManyCols(a.r ?? `${colName(next)}${r + 1}`);
      next = ci + 1;
      const body = cm.body;
      const raw = firstBody(body, 'v');
      let value: ReadCellValue = null;
      if (a.t === 's') value = raw === undefined ? null : (shared[Number(raw)] ?? '');
      else if (a.t === 'd') value = raw === undefined ? null : isoDate(unescapeXml(raw));
      else if (a.t === 'inlineStr') value = textOf(body);
      else if (a.t === 'str') value = raw === undefined ? '' : unescapeXml(raw);
      else if (a.t === 'b') value = raw === '1';
      else if (a.t === 'e') value = raw === undefined ? null : `#${unescapeXml(raw).replace(/^#/, '')}`;
      else if (raw !== undefined) {
        const n = Number(raw);
        value = dateStyles[Number(a.s ?? 0)] ? fromSerial(n) : n;
      }
      if (ci >= row.length) {
        cells += ci + 1 - row.length;
        if (cells > maxCells) throw new Error(`Too many cells: the sheet is past the limit of ${maxCells} cells`);
        while (row.length < ci) row.push(null);
        row.push(value);
      } else row[ci] = value;
    }
    while (rows.length < r) rows.push([]);
    rows[r] = row;
  }
  // a <sheet> without a name attribute (broken file) gives undefined here; the declared type assumes well-formed files
  return { sheetNames: sheets.map((s) => s.name), sheet: pick.name, rows };
}

/**
 * Rows of a CSV text. The separator is guessed from the first line (comma, semicolon or tab)
 * unless given; quoted fields may hold separators, quotes ("") and line breaks; a BOM is dropped.
 */
export function readCsv(text: string, { separator }: { separator?: string } = {}): string[][] {
  const s = String(text).replace(/^﻿/, '');
  const firstLine = s.slice(0, s.search(/\r?\n|$/));
  const sep =
    separator ??
    [',', ';', '\t']
      .map((c): [string, number] => [c, firstLine.replace(/"[^"]*"/g, '').split(c).length])
      .sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"') {
        if (s[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += ch;
    } else if (ch === '"' && field === '') quoted = true;
    else if (ch === sep) {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && s[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/**
 * Saves bytes as a file download in the browser.
 * @param bytes e.g. the Uint8Array from writeXlsx.
 * @param type MIME type (default .xlsx).
 */
export function downloadBytes(bytes: Uint8Array<ArrayBuffer> | ArrayBuffer | Blob | string, filename: string, type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'): void {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([bytes], { type }));
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
