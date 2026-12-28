/** Page numbers with ellipses: 1 … 4 5 6 … 20 */
export function pageItems(current: number, count: number): (number | 'prev-more' | 'next-more')[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const items: (number | 'prev-more' | 'next-more')[] = [1];
  const start = Math.max(2, Math.min(current - 2, count - 5));
  const end = Math.min(count - 1, Math.max(current + 2, 6));
  if (start > 2) items.push('prev-more');
  for (let p = start; p <= end; p++) items.push(p);
  if (end < count - 1) items.push('next-more');
  items.push(count);
  return items;
}

/**
 * The page typed in a "Go to" / simple field: the page number, 'invalid' when it is outside 1..count
 * (the field then shows a message instead of quietly moving to the nearest page), or null when nothing
 * was typed. Only digits count; "3x" reads as 3.
 */
export function pageJump(text: string | null | undefined, count: number): number | 'invalid' | null {
  const digits = String(text ?? '').replace(/\D/g, '');
  if (!digits) return null;
  const n = Number.parseInt(digits, 10);
  return n >= 1 && n <= Math.max(1, count) ? n : 'invalid';
}

/** The range of items on `current` page: [from, to] (1-based, inclusive; [0, 0] when there are none). */
export function pageRange(current: number, pageSize: number, total: number): [number, number] {
  if (total <= 0) return [0, 0];
  return [(current - 1) * pageSize + 1, Math.min(current * pageSize, total)];
}
