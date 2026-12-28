/*
 * DocumentViewer logic shared by every framework layer: what kind of file a URL is, safe preview
 * addresses, file sizes and zoom steps.
 */
import { isUnsafeUrl, normalizeUrl } from '../url.ts';

/** How a file is previewed: pdf and text in the browser's own viewer, image as a picture, other not at all. */
export type DocumentKind = 'pdf' | 'image' | 'text' | 'other';

const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|bmp|svg|ico)$/i;
const TEXT_EXT = /\.(txt|csv|log|json|xml|md)$/i;

/** The kind of a file from its MIME type, else its name, else its URL. */
export function documentKind(file: { type?: string | null; name?: string | null; url?: string | null }): DocumentKind {
  const type = String(file.type ?? '').toLowerCase();
  if (type === 'pdf' || type === 'application/pdf') return 'pdf';
  if (type === 'image' || type.startsWith('image/')) return 'image';
  if (type === 'text' || type.startsWith('text/') || type === 'application/json') return 'text';
  if (type && type !== 'auto') return 'other';
  const name = String(file.name ?? '');
  const url = String(file.url ?? '').split(/[?#]/)[0];
  for (const s of [name, url]) {
    if (/\.pdf$/i.test(s)) return 'pdf';
    if (IMAGE_EXT.test(s)) return 'image';
    if (TEXT_EXT.test(s)) return 'text';
  }
  const u = normalizeUrl(file.url ?? '');
  if (/^data:application\/pdf/i.test(u)) return 'pdf';
  if (/^data:image\//i.test(u)) return 'image';
  return 'other';
}

/**
 * Whether a URL may be shown: never script URLs; data: URLs only for images and PDFs (an HTML data: page
 * in a frame could pose as the app).
 */
export function previewable(url: string | null | undefined, kind: DocumentKind): boolean {
  if (!url) return false;
  if (isUnsafeUrl(url, 'resource')) return false;
  // read the scheme as the browser does: "da\tta:" and leading control characters are still data:
  const u = normalizeUrl(url);
  if (!/^data:/i.test(u)) return true;
  return (kind === 'image' && /^data:image\/(?!svg)/i.test(u)) || (kind === 'pdf' && /^data:application\/pdf/i.test(u));
}

/** How far into a PDF its "%PDF-" header may start (readers allow some bytes before it). */
const PDF_HEAD = 1024;

/** Whether the first bytes of a file (as latin1 text) are a PDF: "%PDF-" at the start, or within 1 KB when `loose`. */
export function looksLikePdf(head: string, loose = false): boolean {
  const at = head.indexOf('%PDF-');
  return at === 0 || (loose && at > 0 && at < PDF_HEAD);
}

/** The first bytes of a data: URL as latin1 text, or null when it is not a well-formed data: URL. */
function dataUrlHead(u: string): string | null {
  const comma = u.indexOf(',');
  if (comma < 0) return null;
  const meta = u.slice(5, comma);
  const body = u.slice(comma + 1, comma + 1 + PDF_HEAD * 2);
  try {
    if (/;base64$/i.test(meta)) {
      const b64 = body.replace(/[^A-Za-z0-9+/]/g, '');
      return atob(b64.slice(0, b64.length - (b64.length % 4)));
    }
    return decodeURIComponent(body.replace(/%(?![0-9a-f]{2})/gi, '%25'));
  } catch {
    return null;
  }
}

/**
 * Whether a PDF source may be shown in an unsandboxed frame (the browser's PDF viewer does not load in a
 * sandbox), answered without reading it: true for http(s) and relative addresses (another site's file
 * cannot be read here; the server's Content-Type decides), the content check for data: URLs, and null
 * for blob: URLs, whose content must be read first with `checkPdfSource`.
 */
export function pdfSourceKnown(url: string | null | undefined): boolean | null {
  const u = normalizeUrl(url ?? '');
  if (/^blob:/i.test(u)) return null;
  if (!/^data:/i.test(u)) return !!u;
  const head = dataUrlHead(u);
  return /^data:application\/pdf[;,]/i.test(u) && head !== null && looksLikePdf(head, true);
}

/** What reading a PDF source found: a PDF, something else (not shown unsandboxed), or nothing (could not be read). */
export type PdfSourceResult = 'pdf' | 'other' | 'failed';

/**
 * Reads a PDF source before it is shown unsandboxed. A blob: URL is read: its type must be
 * application/pdf (with "%PDF-" in the first 1 KB) or empty (then "%PDF-" first, so the browser cannot
 * take it for a page), else 'other'. A file that cannot be read (revoked, network error) gives 'failed',
 * so the viewer can say it failed to load instead of blaming the file type. Other sources as
 * `pdfSourceKnown` ('pdf' or 'other').
 */
export async function readPdfSource(url: string | null | undefined, fetcher: typeof fetch = globalThis.fetch): Promise<PdfSourceResult> {
  const known = pdfSourceKnown(url);
  if (known !== null) return known ? 'pdf' : 'other';
  let res: Response;
  try {
    res = await fetcher(normalizeUrl(url ?? ''));
  } catch {
    return 'failed';
  }
  if (!res.ok) return 'failed';
  const type = (res.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (type !== '' && type !== 'application/pdf') return 'other';
  try {
    const bytes = new Uint8Array(await (await res.blob()).slice(0, PDF_HEAD).arrayBuffer());
    let head = '';
    for (const b of bytes) head += String.fromCharCode(b);
    return looksLikePdf(head, type === 'application/pdf') ? 'pdf' : 'other';
  } catch {
    return 'failed';
  }
}

/**
 * Checks that a PDF source is really a PDF before it is shown unsandboxed (`readPdfSource` gave 'pdf').
 * A file named or typed PDF that is really HTML, or one that cannot be read, gives false.
 */
export async function checkPdfSource(url: string | null | undefined, fetcher: typeof fetch = globalThis.fetch): Promise<boolean> {
  return (await readPdfSource(url, fetcher)) === 'pdf';
}

/** A file size for people: 512 B, 12.4 KB, 3.1 MB. */
export function formatFileSize(bytes: number | null | undefined, decimal = '.'): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${(v >= 100 ? Math.round(v).toString() : v.toFixed(1)).replace('.', decimal)} ${units[i]}`;
}

/** Zoom steps of the picture view (1 = 100%). */
export const ZOOM_STEPS: readonly number[] = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];

/** The next zoom step up (dir 1) or down (dir -1) from `zoom`. */
export function nextZoom(zoom: number, dir: 1 | -1): number {
  if (dir > 0) return ZOOM_STEPS.find((s) => s > zoom + 1e-6) ?? ZOOM_STEPS[ZOOM_STEPS.length - 1];
  return [...ZOOM_STEPS].reverse().find((s) => s < zoom - 1e-6) ?? ZOOM_STEPS[0];
}

/** The file name from a URL ("…/files/PO-12.pdf?x=1" -> "PO-12.pdf"). */
/** Whether a URL is a data: URL (read as the browser does). Browsers refuse to open these as links: download them through a blob. */
export function isDataUrl(url: string | null | undefined): boolean {
  return /^data:/i.test(normalizeUrl(url ?? ''));
}

export function fileNameOf(url: string | null | undefined): string {
  const path = String(url ?? '').split(/[?#]/)[0];
  const last = path.split('/').filter(Boolean).pop() ?? '';
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}
