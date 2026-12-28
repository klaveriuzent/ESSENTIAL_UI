// Upload: which picked files may be added, and why the others were not. Shared, framework-free.

/** What the checks read of a picked file. */
export interface PickedFile {
  name: string;
  type?: string;
  size?: number;
}

/** Why a picked file was not added. */
export type UploadRejectReason = 'type' | 'size' | 'count' | 'multiple';

export interface UploadRejection<F extends PickedFile = PickedFile> {
  file: F;
  reason: UploadRejectReason;
}

export interface UploadCheckOptions {
  /** Allowed types, e.g. ".pdf,image/*" */
  accept?: string;
  /** Several files allowed */
  multiple?: boolean;
  /** Largest file in bytes */
  maxSize?: number;
  /** Most files in the list; 1 = a new file replaces the old one */
  maxCount?: number;
  /** Files already in the list */
  current?: number;
}

/** True when the file matches one of the comma-separated accept rules (extension, exact MIME, or "type/*"). Empty accept = all. */
export function matchesAccept(file: PickedFile, accept?: string): boolean {
  const rules = (accept ?? '')
    .split(',')
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);
  if (!rules.length) return true;
  const name = (file.name ?? '').toLowerCase();
  const type = (file.type ?? '').toLowerCase();
  return rules.some((r) => (r.startsWith('.') ? name.endsWith(r) : r.endsWith('/*') ? type.startsWith(r.slice(0, -1)) : type === r));
}

/**
 * Splits picked files into those to add and those rejected (with the reason), in the order picked.
 * Without `multiple` only the first file is taken (a drop is not limited by the file dialog).
 * maxCount > 1 is a hard limit: files beyond the free places are rejected instead of pushing older files out;
 * maxCount 1 keeps replacing the old file.
 */
export function checkFiles<F extends PickedFile>(picked: readonly F[], options: UploadCheckOptions = {}): { accepted: F[]; rejected: UploadRejection<F>[] } {
  const { accept, multiple = false, maxSize, maxCount, current = 0 } = options;
  const accepted: F[] = [];
  const rejected: UploadRejection<F>[] = [];
  let free = maxCount && maxCount > 1 ? Math.max(0, maxCount - current) : Infinity;
  picked.forEach((file, i) => {
    if (!multiple && i > 0) rejected.push({ file, reason: 'multiple' });
    else if (!matchesAccept(file, accept)) rejected.push({ file, reason: 'type' });
    else if (maxSize !== undefined && maxSize >= 0 && (file.size ?? 0) > maxSize) rejected.push({ file, reason: 'size' });
    else if (free <= 0) rejected.push({ file, reason: 'count' });
    else {
      accepted.push(file);
      free--;
    }
  });
  return { accepted, rejected };
}

/** Size for people: 512 B, 1.5 KB, 2 MB, 1.2 GB (1024 steps, at most one decimal). */
export function formatBytes(bytes: number, decimalSeparator = '.'): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  const text = (Math.round(value * 10) / 10).toString().replace('.', decimalSeparator);
  return `${text} ${units[unit]}`;
}

/**
 * The accept rules as people read them: ".pdf,.xlsx" -> "PDF, XLSX"; "image/png" -> "PNG";
 * "image/*" -> kind('image') (a locale text such as "images").
 */
export function describeAccept(accept: string | undefined, kind: (k: string) => string = (k) => `${k}/*`): string {
  const parts = (accept ?? '')
    .split(',')
    .map((r) => r.trim())
    .filter(Boolean)
    .map((r) => (r.startsWith('.') ? r.slice(1).toUpperCase() : r.endsWith('/*') ? kind(r.slice(0, -2).toLowerCase()) : (r.split('/')[1] ?? r).split('+')[0].toUpperCase()));
  return [...new Set(parts)].join(', ');
}
