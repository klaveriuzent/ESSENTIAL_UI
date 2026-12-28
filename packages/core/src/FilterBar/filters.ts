/*
 * Pure logic of FilterBar. A filter is { field, op, value }; all filters must match (AND).
 * Field types: text, number, select (options), date ('YYYY-MM-DD' values or Dates).
 */

export type FilterFieldType = 'text' | 'number' | 'select' | 'date';
export type FilterOperator =
  | 'contains'
  | 'notContains'
  | 'eq'
  | 'ne'
  | 'startsWith'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'between'
  | 'in'
  | 'notIn'
  | 'on'
  | 'before'
  | 'after';

/**
 * One applied filter: all filters must match (AND).
 */
export interface Filter {
  /** The field's key. */
  field: string;
  op: FilterOperator | (string & {});
  /** A text / number / 'YYYY-MM-DD'; [from, to] for 'between'; a list for 'in' / 'notIn'. */
  value?: unknown;
}

/**
 * A field rows can be filtered on.
 */
export interface FilterField<R = unknown> {
  key: string;
  label?: string;
  /** Default 'text'. */
  type?: FilterFieldType;
  /** Row property to read (default `key`). */
  dataIndex?: string;
  /** Reads the value instead of `dataIndex` (method syntax, so a field typed for a row type fits the plain helpers). */
  getValue?(row: R): unknown;
  /** For select fields. */
  options?: Array<{ value: unknown; label?: unknown }>;
  /** Instead of the type's default operators. */
  operators?: Array<FilterOperator | (string & {})>;
  /** false leaves the field out of the search text. */
  searchable?: boolean;
}

export const OPERATORS: Record<FilterFieldType, FilterOperator[]> = {
  text: ['contains', 'notContains', 'eq', 'startsWith'],
  number: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'between'],
  select: ['in', 'notIn'],
  date: ['between', 'on', 'before', 'after'],
};

export const operatorsOf = (field: FilterField): Array<FilterOperator | (string & {})> => field.operators ?? OPERATORS[field.type ?? 'text'] ?? OPERATORS.text;

/**
 * The value of a row for a field: getValue(row), or row[dataIndex ?? key].
 */
export const valueOf = <R>(row: R, field: FilterField<R>): unknown =>
  field.getValue ? field.getValue(row) : (row as Record<string, unknown>)[field.dataIndex ?? field.key];

const blank = (v: unknown): boolean => v === undefined || v === null || v === '';

/**
 * Whether a filter has what it needs to be applied.
 */
export function isComplete(filter: Partial<Filter> | null | undefined): boolean {
  const v = filter?.value;
  if (filter?.op === 'between') return Array.isArray(v) && !blank(v[0]) && !blank(v[1]);
  if (Array.isArray(v)) return v.length > 0;
  return !blank(v);
}

const pad = (n: number): string => String(n).padStart(2, '0');
const day = (v: unknown): string => (v instanceof Date ? `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}` : String(v ?? '').slice(0, 10));
const lower = (v: unknown): string => String(v ?? '').toLowerCase();

/**
 * Whether one row passes one filter.
 */
export function matches<R>(row: R, filter: Filter, field: FilterField<R>): boolean {
  const v = valueOf(row, field);
  const x = filter.value;
  // what the operator expects: a [from, to] pair for 'between', a 'YYYY-MM-DD' text for the date operators
  const pair = x as [unknown, unknown];
  const date = x as string;
  const type = field.type ?? 'text';
  const num = Number(v);
  switch (filter.op) {
    case 'contains':
      return lower(v).includes(lower(x));
    case 'notContains':
      return !lower(v).includes(lower(x));
    case 'startsWith':
      return lower(v).startsWith(lower(x));
    case 'eq':
      return type === 'number' ? !blank(v) && num === Number(x) : lower(v) === lower(x);
    case 'ne':
      return type === 'number' ? blank(v) || num !== Number(x) : lower(v) !== lower(x);
    case 'gt':
      return !blank(v) && num > Number(x);
    case 'gte':
      return !blank(v) && num >= Number(x);
    case 'lt':
      return !blank(v) && num < Number(x);
    case 'lte':
      return !blank(v) && num <= Number(x);
    case 'between':
      if (blank(v)) return false;
      if (type === 'date') return day(v) >= (pair[0] as string) && day(v) <= (pair[1] as string);
      return num >= Math.min(Number(pair[0]), Number(pair[1])) && num <= Math.max(Number(pair[0]), Number(pair[1]));
    case 'in':
    case 'notIn': {
      const has = ([] as unknown[]).concat(v).some((item) => ([] as unknown[]).concat(x).includes(item));
      return filter.op === 'in' ? has : !has;
    }
    case 'on':
      return !blank(v) && day(v) === x;
    case 'before':
      return !blank(v) && day(v) < date;
    case 'after':
      return !blank(v) && day(v) > date;
    default:
      return true;
  }
}

/**
 * Display text of a field value (option labels for select fields).
 */
export function textOf<R>(row: R, field: FilterField<R>): string {
  const v = valueOf(row, field);
  const options = field.options;
  if (field.type === 'select' && options) {
    return ([] as unknown[])
      .concat(v)
      .map((item) => options.find((o) => o.value === item)?.label ?? item)
      .join(' ');
  }
  return blank(v) ? '' : String(v);
}

/**
 * Rows that pass every complete filter and contain the search text in one of the searchable fields
 * (fields without searchable: false).
 */
export function applyFilters<R>(rows: R[], filters: Filter[] = [], fields: Array<FilterField<R>> = [], search = ''): R[] {
  const byKey = Object.fromEntries(fields.map((f) => [f.key, f]));
  const active = filters.filter((f) => byKey[f.field] && isComplete(f));
  const q = lower(search).trim();
  const searchable = fields.filter((f) => f.searchable !== false);
  return rows.filter((row) => active.every((f) => matches(row, f, byKey[f.field])) && (!q || searchable.some((f) => lower(textOf(row, f)).includes(q))));
}

/**
 * Short text of a filter value for its chip: "Pending, Approved +1", "10 – 20", "2026-12-01 – 2026-12-31".
 * @param max Labels shown before "+n".
 */
export function describeValue(filter: Filter, field: FilterField, max = 2): string {
  const v = filter.value;
  const fmt = (x: unknown): string => (field.type === 'number' && typeof x === 'number' ? x.toLocaleString() : String(x));
  if (filter.op === 'between' && Array.isArray(v)) return `${fmt(v[0])} – ${fmt(v[1])}`;
  if (Array.isArray(v)) {
    const labels = v.map((item) => field.options?.find((o) => o.value === item)?.label ?? String(item));
    return labels.length > max ? `${labels.slice(0, max).join(', ')} +${labels.length - max}` : labels.join(', ');
  }
  return blank(v) ? '' : fmt(v);
}

/**
 * Filters as a short text for the page address (a URL search parameter) or storage: JSON of [field, op, value]
 * triples. Empty filters give ''. Read it back with parseFilters.
 */
export function serializeFilters(filters: Filter[] | null | undefined): string {
  const list = (filters ?? []).filter((f) => f && typeof f.field === 'string' && typeof f.op === 'string');
  return list.length ? JSON.stringify(list.map((f) => (f.value === undefined ? [f.field, f.op] : [f.field, f.op, f.value]))) : '';
}

/**
 * Filters from a serializeFilters text (e.g. a URL search parameter). A missing, broken or foreign text gives [];
 * entries without a text field and operator are left out. Pass fields to drop filters on unknown fields.
 */
export function parseFilters(text: string | null | undefined, fields?: FilterField[]): Filter[] {
  if (!text) return [];
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  const known = fields ? new Set(fields.map((f) => f.key)) : null;
  const out: Filter[] = [];
  for (const item of data) {
    if (!Array.isArray(item) || typeof item[0] !== 'string' || typeof item[1] !== 'string' || !item[0] || !item[1]) continue;
    if (known && !known.has(item[0])) continue;
    out.push(item.length > 2 ? { field: item[0], op: item[1], value: item[2] } : { field: item[0], op: item[1] });
  }
  return out;
}
