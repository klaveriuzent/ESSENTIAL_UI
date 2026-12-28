/*
 * Descriptions logic shared by every framework layer: rows, columns that fit the box, empty values.
 */

/** An item with a span: a number of columns, or 'filled' for the rest of the row. */
export interface SpanItem {
  span?: number | 'filled';
}

/** Narrowest cell before the columns are cut: a label above its value (plain or bordered vertical). */
export const MIN_CELL_STACKED = 160;
/** Narrowest label + value pair beside each other (bordered horizontal). */
export const MIN_CELL_SIDE = 260;
/** Below this box width the bordered horizontal layout puts each label above its value. */
export const STACK_BELOW = 480;

/**
 * Splits items into rows of `columns` spans; the last item of a row stretches to fill it.
 * Returns copies with `span` as a number.
 */
export function toRows<T extends SpanItem>(items: readonly T[], columns: number): Array<Array<Omit<T, 'span'> & { span: number }>> {
  type Placed = Omit<T, 'span'> & { span: number };
  const rows: Placed[][] = [];
  let row: Placed[] = [];
  let used = 0;
  items.forEach((item, i) => {
    const want = item.span === 'filled' ? columns - used : Math.max(1, Math.min(item.span ?? 1, columns));
    if (used + want > columns && row.length) {
      row.at(-1)!.span += columns - used;
      rows.push(row);
      row = [];
      used = 0;
    }
    row.push({ ...item, span: item.span === 'filled' ? columns - used : want } as Placed);
    used += row.at(-1)!.span;
    if (used >= columns || i === items.length - 1) {
      row.at(-1)!.span += columns - used;
      rows.push(row);
      row = [];
      used = 0;
    }
  });
  return rows;
}

/**
 * Columns that fit a box `width` px wide: never more than `columns`, never fewer than 1.
 * Without a width (server render, not measured yet) the asked number is kept.
 */
export function fitColumns(columns: number, width: number | null | undefined, minCell: number): number {
  const asked = Math.max(1, Math.floor(columns) || 1);
  if (!width || width <= 0) return asked;
  return Math.max(1, Math.min(asked, Math.floor(width / minCell)));
}

/** True when a value shows nothing: null, undefined, false or an empty / blank string. */
export function isEmptyValue(value: unknown): boolean {
  return value === null || value === undefined || value === false || (typeof value === 'string' && value.trim() === '');
}
