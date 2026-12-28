/*
 * Pure helpers of KanbanBoard: items are one flat array; each item names its column in `field` (and,
 * with swimlanes, its lane in `laneField`). The order of the array is the order of the cards inside
 * every column / lane cell.
 */

/**
 * A CSS url() of a URL that cannot end early: quotes, backslashes, parentheses and line breaks are
 * percent-encoded, so the value cannot close the url() and add another one (or another property).
 */
export const cssUrl = (url: unknown): string => `url("${String(url).replace(/["'\\()\t\n\f\r ]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')}`)}")`;

/**
 * CSS background of a card cover: an image URL (http(s), a path, or data:) as a safe url(), or a color.
 * A color that holds url(), image(), a backslash, ';' or braces is refused (undefined), so a cover cannot
 * load another image or add properties.
 * @param mapColor e.g. theme names to CSS variables.
 */
export function coverBackground(cover: unknown, mapColor: (color: string) => string = (c) => c): string | undefined {
  if (cover === null || cover === undefined || cover === '') return undefined;
  const s = String(cover);
  if (/^(https?:|\/|data:)/.test(s)) return `center / cover ${cssUrl(s)}`;
  if (/[\\;{}<>]|url\s*\(|image(-set)?\s*\(|element\s*\(/i.test(s)) return undefined;
  return mapColor(s);
}

/** A board item: any object; its column, lane and key live in fields named by the board. */
type Item = object;

const fieldOf = (it: Item, name: string): unknown => (it as Record<string, unknown>)[name];

const inCell = (it: Item, column: unknown, field: string, laneField: string | undefined, lane: unknown): boolean =>
  fieldOf(it, field) === column && (!laneField || fieldOf(it, laneField) === lane);

/**
 * Items of one column (and lane, when laneField is given), in board order.
 */
export const itemsOf = <T extends Item>(
  items: T[],
  column: unknown,
  field = 'column',
  { laneField, lane }: { laneField?: string; lane?: unknown } = {},
): T[] => items.filter((it) => inCell(it, column, field, laneField, lane));

/**
 * Moves the item with `key` to `toColumn` (and `toLane`) at position `toIndex` among that cell's other
 * items. Returns a new array (the input is not changed); unknown keys return the same array.
 */
export function moveItem<T extends Item>(
  items: T[],
  key: unknown,
  toColumn: unknown,
  toIndex: number,
  { rowKey = 'key', field = 'column', laneField, toLane }: { rowKey?: string; field?: string; laneField?: string; toLane?: unknown } = {},
): T[] {
  const from = items.findIndex((it) => fieldOf(it, rowKey) === key);
  if (from < 0) return items;
  const lane = laneField ? (toLane !== undefined ? toLane : fieldOf(items[from], laneField)) : undefined;
  const moved = { ...items[from], [field]: toColumn, ...(laneField ? { [laneField]: lane } : {}) } as T;
  const rest = items.filter((_, i) => i !== from);
  const targets = rest.filter((it) => inCell(it, toColumn, field, laneField, lane));
  const index = Math.max(0, Math.min(toIndex, targets.length));
  // insert before the cell's item now at `index`, or after its last item
  let at: number;
  if (index < targets.length) at = rest.indexOf(targets[index]);
  else if (targets.length) at = rest.indexOf(targets.at(-1) as T) + 1;
  else at = rest.length;
  return [...rest.slice(0, at), moved, ...rest.slice(at)];
}

/**
 * Where an item sits: { column, lane, index } (index within its cell), or null.
 */
export function positionOf(
  items: Item[],
  key: unknown,
  { rowKey = 'key', field = 'column', laneField }: { rowKey?: string; field?: string; laneField?: string } = {},
): { column: unknown; lane?: unknown; index: number } | null {
  const item = items.find((it) => fieldOf(it, rowKey) === key);
  if (!item) return null;
  const lane = laneField ? fieldOf(item, laneField) : undefined;
  const index = itemsOf(items, fieldOf(item, field), field, { laneField, lane }).indexOf(item);
  return laneField ? { column: fieldOf(item, field), lane, index } : { column: fieldOf(item, field), index };
}

/**
 * What a key press on a focused card does (arrow keys are handled apart):
 * - not held: Enter opens the card when the board has onItemClick ('open'), else picks it up;
 *   Space always picks it up ('pick')
 * - held: Space / Enter drop it ('drop'), Escape puts it back ('cancel')
 * Returns null for other keys.
 */
export function cardKeyAction(
  key: string,
  { held = false, clickable = false }: { held?: boolean; clickable?: boolean } = {},
): 'open' | 'pick' | 'drop' | 'cancel' | null {
  if (held) {
    if (key === ' ' || key === 'Enter') return 'drop';
    if (key === 'Escape') return 'cancel';
    return null;
  }
  if (key === 'Enter') return clickable ? 'open' : 'pick';
  if (key === ' ') return 'pick';
  return null;
}

/**
 * What a canMove answer means: false or a non-empty string refuses the move (the string is the reason
 * shown to the user); anything else (true, undefined, '') allows it.
 */
export function moveVerdict(answer: unknown): { ok: true } | { ok: false; reason?: string } {
  if (answer === false) return { ok: false };
  if (typeof answer === 'string' && answer.trim() !== '') return { ok: false, reason: answer };
  return { ok: true };
}

/**
 * The next column a held card can go to with an arrow key: steps from `from` by `step` (-1 or 1),
 * passing over the columns `skip` names (e.g. folded ones) and those `allowed` refuses.
 * Returns the index, or -1 when no column in that direction takes the card, plus the first refused
 * index (for the message), or -1.
 */
export function nextColumnIndex(
  count: number,
  from: number,
  step: 1 | -1,
  { allowed = () => true, skip = () => false }: { allowed?: (index: number) => boolean; skip?: (index: number) => boolean } = {},
): { index: number; refused: number } {
  let refused = -1;
  for (let i = from + step; i >= 0 && i < count; i += step) {
    if (skip(i)) continue;
    if (allowed(i)) return { index: i, refused };
    if (refused < 0) refused = i;
  }
  return { index: -1, refused };
}

/** Share of a work-in-progress limit used, 0..n (1 = full), and its tone. */
export function wipLevel(count: number, limit: number | null | undefined): { ratio: number; tone: 'over' | 'near' | 'ok' } | null {
  if (!limit) return null;
  const ratio = count / limit;
  return { ratio, tone: ratio > 1 ? 'over' : ratio >= 0.8 ? 'near' : 'ok' };
}
