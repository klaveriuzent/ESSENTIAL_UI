/*
 * A native spreadsheet chart (DrawingML chart part) for writeXlsx: columns and / or lines, on one value axis
 * or on two (the second on the right). The series point at sheet cells, so the chart follows edits made in
 * the spreadsheet, and carry their values too, so viewers that do not recalculate still draw it.
 * Put it on a sheet with XlsxSheet.charts: [{ from: [col, row], to: [col, row], xml: xlsxChart({...}) }].
 */
import { escapeXml, THIS_SHEET } from './xlsx.ts';

/** One series of xlsxChart(). */
export interface XlsxChartSeries {
  /** Legend text. */
  name: string;
  /** Cell holding the name, e.g. '$A$20' (this sheet) or "'Data'!$A$20". */
  nameRef?: string;
  /** Cells of the values, e.g. '$F$20:$S$20' (this sheet) or "'Data'!$F$20:$S$20". */
  ref: string;
  /** The values now; null = no point (a line stops there). */
  values: readonly (number | null | undefined)[];
  /** @default 'bar' */
  type?: 'bar' | 'line';
  /** The secondary axis is on the right. @default 'primary' */
  axis?: 'primary' | 'secondary';
  /** '#RRGGBB'. */
  color?: string;
  /** A dashed line. */
  dash?: boolean;
}

/** Options of xlsxChart(). */
export interface XlsxChartOptions {
  title?: string;
  /** The category axis: cells and their values (text or numbers). */
  categories: { ref: string; values: readonly (string | number)[] };
  series: readonly XlsxChartSeries[];
  /** Top of the secondary axis, which starts at 0 (e.g. 100 for a running total in %). */
  secondaryMax?: number;
  /** The secondary axis (or the only one) labels its numbers with a % sign; the values are already 0–100. */
  percent?: boolean;
}

const A = 'http://schemas.openxmlformats.org/drawingml/2006/main';

/** A reference with the sheet name; without one it points at the sheet the chart is on. */
const fullRef = (ref: string) => (ref.includes('!') ? '' : `${THIS_SHEET}!`) + escapeXml(ref);
const points = (values: readonly unknown[]) =>
  `<c:ptCount val="${values.length}"/>` +
  values.map((v, i) => (v === null || v === undefined || (typeof v === 'number' && !Number.isFinite(v)) ? '' : `<c:pt idx="${i}"><c:v>${escapeXml(v)}</c:v></c:pt>`)).join('');
const numRef = (ref: string, values: readonly unknown[]) => `<c:numRef><c:f>${fullRef(ref)}</c:f><c:numCache><c:formatCode>General</c:formatCode>${points(values)}</c:numCache></c:numRef>`;
const fill = (color: string | undefined) => (color ? `<a:solidFill><a:srgbClr val="${color.replace('#', '').toUpperCase()}"/></a:solidFill>` : '');

/**
 * The XML of a chart part for XlsxSheet.charts: bars (columns) and lines, a legend below, blanks left as gaps.
 */
export function xlsxChart(o: XlsxChartOptions): string {
  const cats = o.categories;
  const textCats = cats.values.some((v) => typeof v !== 'number');
  const cat = textCats
    ? `<c:cat><c:strRef><c:f>${fullRef(cats.ref)}</c:f><c:strCache>${points(cats.values)}</c:strCache></c:strRef></c:cat>`
    : `<c:cat>${numRef(cats.ref, cats.values)}</c:cat>`;
  const two = o.series.some((s) => s.axis === 'secondary') && o.series.some((s) => s.axis !== 'secondary');
  let idx = 0;
  // one chart group per kind and axis; the element order follows the chart schema
  const groups = (['primary', 'secondary'] as const).flatMap((axis) =>
    (['bar', 'line'] as const).map((type) => {
      const list = o.series.filter((s) => (s.type ?? 'bar') === type && (two ? (s.axis ?? 'primary') === axis : axis === 'primary'));
      if (!list.length) return '';
      const ser = list
        .map((s) => {
          const i = idx++;
          const tx = s.nameRef
            ? `<c:strRef><c:f>${fullRef(s.nameRef)}</c:f><c:strCache>${points([s.name])}</c:strCache></c:strRef>`
            : `<c:v>${escapeXml(s.name)}</c:v>`;
          const look =
            type === 'bar'
              ? `<c:spPr>${fill(s.color)}</c:spPr><c:invertIfNegative val="0"/>`
              : `<c:spPr><a:ln w="${s.dash ? 19050 : 28575}" cap="rnd">${fill(s.color)}${s.dash ? '<a:prstDash val="dash"/>' : ''}<a:round/></a:ln></c:spPr>` +
                `<c:marker><c:symbol val="${s.dash ? 'none' : 'circle'}"/>${s.dash ? '' : `<c:size val="4"/><c:spPr>${fill(s.color)}<a:ln>${fill(s.color)}</a:ln></c:spPr>`}</c:marker>`;
          return `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx>${tx}</c:tx>${look}${cat}<c:val>${numRef(s.ref, s.values)}</c:val>${type === 'line' ? '<c:smooth val="0"/>' : ''}</c:ser>`;
        })
        .join('');
      const ax = axis === 'primary' ? '<c:axId val="1001"/><c:axId val="1002"/>' : '<c:axId val="1003"/><c:axId val="1004"/>';
      return type === 'bar'
        ? `<c:barChart><c:barDir val="col"/><c:grouping val="clustered"/><c:varyColors val="0"/>${ser}<c:gapWidth val="60"/>${ax}</c:barChart>`
        : `<c:lineChart><c:grouping val="standard"/><c:varyColors val="0"/>${ser}<c:marker val="1"/>${ax}</c:lineChart>`;
    })
  );
  const pct = '<c:numFmt formatCode="0&quot;%&quot;" sourceLinked="0"/>';
  const ticks = (major: string) => `<c:majorTickMark val="${major}"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>`;
  const catAx = (id: number, cross: number, hidden: boolean) =>
    `<c:catAx><c:axId val="${id}"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="${hidden ? 1 : 0}"/><c:axPos val="b"/>` +
    `<c:numFmt formatCode="General" sourceLinked="1"/>${ticks(hidden ? 'none' : 'out')}<c:crossAx val="${cross}"/><c:crosses val="autoZero"/>` +
    '<c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="0"/></c:catAx>';
  // gridlines on the right axis when there are two (its 0–100 steps), else on the only one
  const valAx = (id: number, cross: number, right: boolean, fmt: string, scale: string, unit: string) =>
    `<c:valAx><c:axId val="${id}"/><c:scaling><c:orientation val="minMax"/>${scale}</c:scaling><c:delete val="0"/><c:axPos val="${right ? 'r' : 'l'}"/>` +
    (right || !two ? `<c:majorGridlines><c:spPr><a:ln w="6350">${fill('#E5E7EB')}</a:ln></c:spPr></c:majorGridlines>` : '') +
    `${fmt}${ticks('out')}<c:crossAx val="${cross}"/><c:crosses val="${right ? 'max' : 'autoZero'}"/><c:crossBetween val="between"/>${unit}</c:valAx>`;
  const max = o.secondaryMax;
  const scale2 = max !== undefined ? `<c:max val="${max}"/><c:min val="0"/>` : '';
  const unit2 = max !== undefined && max > 0 ? `<c:majorUnit val="${max / 10}"/>` : '';
  const general = '<c:numFmt formatCode="General" sourceLinked="0"/>';
  const axes = two
    ? catAx(1001, 1002, false) + valAx(1002, 1001, false, general, '', '') + catAx(1003, 1004, true) + valAx(1004, 1003, true, o.percent ? pct : general, scale2, unit2)
    : catAx(1001, 1002, false) + valAx(1002, 1001, false, o.percent ? pct : general, '', '');
  const title = o.title
    ? `<c:title><c:tx><c:rich><a:bodyPr/><a:p><a:pPr><a:defRPr sz="1200" b="1"/></a:pPr><a:r><a:rPr lang="en-US" sz="1200" b="1"/><a:t>${escapeXml(o.title)}</a:t></a:r></a:p></c:rich></c:tx><c:overlay val="0"/></c:title><c:autoTitleDeleted val="0"/>`
    : '<c:autoTitleDeleted val="1"/>';
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    `<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="${A}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<c:roundedCorners val="0"/><c:chart>${title}<c:plotArea><c:layout/>${groups.join('')}${axes}</c:plotArea>` +
    '<c:legend><c:legendPos val="b"/><c:overlay val="0"/></c:legend><c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart></c:chartSpace>'
  );
}
