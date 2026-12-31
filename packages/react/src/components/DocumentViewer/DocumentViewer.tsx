import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { documentKind, fileNameOf, formatFileSize, isDataUrl, nextZoom, pdfSourceKnown, previewable, readPdfSource } from '@klaveriuzent/essential-ui-core/DocumentViewer/viewer.js';
import type { DocumentKind, PdfSourceResult } from '@klaveriuzent/essential-ui-core/DocumentViewer/viewer.js';
import {
  DOCUMENT_VIEWER_ACTIONS,
  DOCUMENT_VIEWER_BODY,
  DOCUMENT_VIEWER_EMPTY,
  DOCUMENT_VIEWER_FALLBACK,
  DOCUMENT_VIEWER_FALLBACK_ICON,
  DOCUMENT_VIEWER_FALLBACK_NAME,
  DOCUMENT_VIEWER_FALLBACK_TEXT,
  DOCUMENT_VIEWER_FRAME,
  DOCUMENT_VIEWER_IMAGE,
  DOCUMENT_VIEWER_LOADING,
  DOCUMENT_VIEWER_META,
  DOCUMENT_VIEWER_NAME,
  DOCUMENT_VIEWER_SEP,
  DOCUMENT_VIEWER_STAGE,
  DOCUMENT_VIEWER_TABS,
  DOCUMENT_VIEWER_TAB_NAME,
  DOCUMENT_VIEWER_TITLE,
  DOCUMENT_VIEWER_TOOLBAR,
  DOCUMENT_VIEWER_ZOOM,
  documentViewerRootClass,
  documentViewerTabClass,
} from '@klaveriuzent/essential-ui-core/recipes/document-viewer.js';
import type { DocumentViewerPart } from '@klaveriuzent/essential-ui-core/recipes/document-viewer.js';
import { isUnsafeUrl, safeUrl } from '@klaveriuzent/essential-ui-core/url.js';
import { ChevronLeft, ChevronRight, Download, ExternalLink, File, FileText, Image as ImageIcon, Maximize, Minimize, RotateCw, ZoomIn, ZoomOut } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import Button from '../Button/Button.tsx';
import Spin from '../Spin/Spin.tsx';
import Tooltip from '../Tooltip/Tooltip.tsx';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';

export type { DocumentKind, DocumentViewerPart };

/** One file of a DocumentViewer. */
export interface DocumentViewerFile {
  /** Unique key. @default the url */
  key?: string;
  /**
   * Address of the file (http(s), a blob: URL from URL.createObjectURL, or a data: URL of a picture / PDF).
   * A blob: / data: PDF is read first and shown only when it really is a PDF; an http(s) PDF is shown as
   * its server sends it (serve it with Content-Type: application/pdf).
   */
  url: string;
  /** Name shown in the toolbar and used when downloading. @default the last part of the url */
  name?: string;
  /** How to preview it: pdf, image, text, other, or a MIME type. @default from the name / url */
  type?: DocumentKind | string;
  /** Size in bytes, shown next to the name. */
  size?: number;
  /** Text read by screen readers for a picture (what it shows). @default the name */
  alt?: string;
}

export interface DocumentViewerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'onChange'>, PartProps<DocumentViewerPart> {
  /** The files to preview; several files get a strip of tabs. */
  files?: DocumentViewerFile[];
  /** Key of the file shown (controlled). */
  activeKey?: string;
  /** Key of the file shown at first. @default the first file */
  defaultActiveKey?: string;
  /** Called when another file is chosen. */
  onChange?: (key: string, file: DocumentViewerFile) => void;
  /** Height of the viewer. @default 480 */
  height?: number | string;
  /** A border around it. @default true */
  bordered?: boolean;
  /** Toolbar buttons to show; false hides the toolbar. @default all */
  toolbar?: boolean | { download?: boolean; open?: boolean; fullscreen?: boolean; zoom?: boolean; rotate?: boolean };
  /** Own content at the end of the toolbar (e.g. an Approve button). */
  extra?: ReactNode;
  /** Texts. */
  locale?: Partial<typeof DEFAULT_LOCALE>;
}

const DEFAULT_LOCALE = {
  label: 'Document preview',
  files: 'Files',
  toolbar: 'Document tools',
  previous: 'Previous file',
  next: 'Next file',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Fit to view',
  zoomLabel: (percent: number) => `Zoom ${percent}%, fit to view`,
  zoomStatus: (percent: number) => `Zoom ${percent}%`,
  zoomOutLimit: 'Already the smallest size',
  zoomInLimit: 'Already the largest size',
  firstFile: 'This is the first file',
  lastFile: 'This is the last file',
  loading: 'Loading file…',
  rotate: 'Rotate',
  download: 'Download',
  open: 'Open in new tab',
  fullscreen: 'Full screen',
  exitFullscreen: 'Exit full screen',
  noPreview: 'No preview for this file type. Download it to open it.',
  loadError: 'The file could not be loaded. It may be damaged or no longer available; try downloading it.',
  blocked: 'This address cannot be shown.',
  empty: 'No file',
  position: (n: number, total: number) => `File ${n} of ${total}`,
};

const ICONS = { ChevronLeft, ChevronRight, Download, ExternalLink, File, FileText, Image: ImageIcon, Maximize, Minimize, RotateCw, ZoomIn, ZoomOut };

const keyOf = (f: DocumentViewerFile) => f.key ?? f.url;

/**
 * Previews attachments (PDF, pictures, text) inside the page, e.g. next to an approval form, so they need
 * not be downloaded first. PDFs open in the browser's own viewer; pictures can be zoomed and rotated;
 * other files show a download button. Defaults can come from <ConfigProvider components={{ DocumentViewer: {...} }}>.
 */
export default function DocumentViewer(props: DocumentViewerProps): ReactNode {
  const {
    files = [],
    activeKey,
    defaultActiveKey,
    onChange,
    height = 480,
    bordered = true,
    toolbar = true,
    extra,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('DocumentViewer', props);
  const locale = useComponentLocale('DocumentViewer', DEFAULT_LOCALE, localeProp);
  const icons = useIcons(ICONS);
  const slot = slots('document-viewer', { className, style, classNames, styles });
  const id = useId();

  const [ownKey, setOwnKey] = useState(defaultActiveKey);
  const wanted = activeKey ?? ownKey;
  const index = Math.max(0, files.findIndex((f) => keyOf(f) === wanted));
  const file: DocumentViewerFile | undefined = files[index];
  const choose = (i: number) => {
    const f = files[i];
    if (!f || i === index) return;
    if (activeKey === undefined) setOwnKey(keyOf(f));
    onChange?.(keyOf(f), f);
  };

  const kind: DocumentKind = file ? documentKind({ type: file.type, name: file.name, url: file.url }) : 'other';
  const name = file ? file.name || fileNameOf(file.url) : '';
  const allowed = !!file && previewable(file.url, kind);
  const src = file && allowed ? String(safeUrl(file.url, 'resource')) : undefined;
  // download / open-in-tab links: not for data: URLs (browsers refuse to navigate to them)
  const linkable = allowed && !isUnsafeUrl(file.url, 'link');
  // a data: picture / PDF is still downloadable, through a blob made on click
  const dataDownload = allowed && !linkable && isDataUrl(file.url);
  const saveData = () => {
    if (!src || typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') return;
    void fetch(src)
      .then((r) => r.blob())
      .then((blob) => {
        const href = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = href;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(href), 1000);
      })
      .catch(() => {});
  };

  // a blob: "PDF" may really be a page (a file named .pdf): read it first, and show it unsandboxed only when
  // it is a PDF. http(s) files cannot be read from another site; their server's Content-Type decides.
  const pdfSrc = kind === 'pdf' ? src : undefined;
  const pdfKnown = pdfSrc ? pdfSourceKnown(pdfSrc) : true;
  const [pdfChecked, setPdfChecked] = useState<{ src: string; result: PdfSourceResult } | null>(null);
  useEffect(() => {
    if (!pdfSrc || pdfKnown !== null) return;
    let live = true;
    void readPdfSource(pdfSrc).then((result) => {
      if (live) setPdfChecked({ src: pdfSrc, result });
    });
    return () => {
      live = false;
    };
  }, [pdfSrc, pdfKnown]);
  // 'pdf', 'other' (not one), 'failed' (could not be read), undefined: still being read
  const pdfRead: PdfSourceResult | undefined = pdfKnown !== null ? (pdfKnown ? 'pdf' : 'other') : pdfChecked && pdfChecked.src === pdfSrc ? pdfChecked.result : undefined;
  const pdfOk = pdfRead === undefined ? undefined : pdfRead === 'pdf';
  const openable = linkable && (kind !== 'pdf' || pdfOk === true);

  // picture view: zoom (null = fit), rotation, load error; reset for every file
  const [zoom, setZoom] = useState<number | null>(null);
  const [turn, setTurn] = useState(0);
  const [failed, setFailed] = useState(false);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  // the zoom said to screen readers after a zoom button was used (focus stays on the button)
  const [zoomSaid, setZoomSaid] = useState('');
  const fileKey = file ? keyOf(file) : '';
  // reset while rendering the new file, not in an effect after it was painted: the new picture must not
  // show one frame with the old file's size, and a cached picture may load (onLoad) before such an
  // effect would run, which then wiped its size and left it hidden
  const [shownKey, setShownKey] = useState(fileKey);
  if (shownKey !== fileKey) {
    setShownKey(fileKey);
    setZoom(null);
    setTurn(0);
    setFailed(false);
    setNatural(null);
    setZoomSaid('');
  }

  // the size of the view, for "fit"
  const bodyRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => setView({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const sideways = turn % 180 !== 0;
  const boxW = natural ? (sideways ? natural.h : natural.w) : 0;
  const boxH = natural ? (sideways ? natural.w : natural.h) : 0;
  const fit = natural && view.w > 0 && view.h > 0 ? Math.min(1, (view.w - 32) / boxW, (view.h - 32) / boxH) : 1;
  const scale = zoom ?? Math.max(0.05, fit);

  // full screen
  const rootRef = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  useEffect(() => {
    const on = () => setFull(typeof document !== 'undefined' && document.fullscreenElement === rootRef.current);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  const canFull = typeof document !== 'undefined' && !!document.fullscreenEnabled;
  const toggleFull = () => {
    if (full) void document.exitFullscreen?.();
    else void rootRef.current?.requestFullscreen?.();
  };

  const show = toolbar === false ? null : { download: true, open: true, fullscreen: true, zoom: true, rotate: true, ...(toolbar === true ? {} : toolbar) };
  const isImage = kind === 'image' && allowed && !failed;

  // at a limit (smallest / largest zoom, first / last file) a button is aria-disabled with the reason, not
  // disabled: a disabled button drops the keyboard focus to the page
  const tool = (label: string, icon: ReactNode, onClick: () => void, limit?: string) => (
    <Tooltip title={label}>
      <Button type="text" size="small" icon={icon} aria-label={label} disabled={!!limit} disabledReason={limit} onClick={onClick} />
    </Tooltip>
  );
  const zoomTo = (next: number | null) => {
    setZoom(next);
    setZoomSaid(locale.zoomStatus(Math.round((next ?? Math.max(0.05, fit)) * 100)));
  };

  // the toolbar: left / right arrows move between its buttons and links
  const onToolbarKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
    const target = e.target as HTMLElement;
    if (!target.matches('button, a[href]')) return; // a field in `extra` keeps its own arrow keys
    const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]')).filter((el) => el.tabIndex >= 0);
    const at = items.indexOf(target);
    if (at < 0 || !items.length) return;
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (at + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
    e.preventDefault();
    items[to].focus();
  };

  // the tab strip: arrow keys move between files
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const onTabsKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const to = e.key === 'Home' ? 0 : e.key === 'End' ? files.length - 1 : step ? (index + step + files.length) % files.length : -1;
    if (to < 0) return;
    e.preventDefault();
    choose(to);
    tabRefs.current[to]?.focus();
  };

  const kindIcon = (k: DocumentKind, size: number) =>
    k === 'image' ? <icons.Image size={size} aria-hidden="true" /> : k === 'pdf' || k === 'text' ? <icons.FileText size={size} aria-hidden="true" /> : <icons.File size={size} aria-hidden="true" />;

  const loader = (
    <div className={DOCUMENT_VIEWER_LOADING}>
      <Spin tip={locale.loading} delay={150} />
    </div>
  );

  const fallback = (text: string) => (
    <div {...slot('fallback', DOCUMENT_VIEWER_FALLBACK)}>
      <span className={DOCUMENT_VIEWER_FALLBACK_ICON}>{kindIcon(kind, 28)}</span>
      <span className={DOCUMENT_VIEWER_FALLBACK_NAME}>{name}</span>
      <span className={DOCUMENT_VIEWER_FALLBACK_TEXT}>{text}</span>
      {linkable && (
        <Button size="small" icon={<icons.Download aria-hidden="true" />} href={file?.url} download={name} className="mt-2">
          {locale.download}
        </Button>
      )}
      {dataDownload && (
        <Button size="small" icon={<icons.Download aria-hidden="true" />} onClick={saveData} className="mt-2">
          {locale.download}
        </Button>
      )}
    </div>
  );

  let content: ReactNode;
  if (!file) content = <div className={DOCUMENT_VIEWER_EMPTY}>{locale.empty}</div>;
  else if (!allowed) content = fallback(locale.blocked);
  else if (failed) content = fallback(locale.loadError);
  else if (kind === 'image') {
    const imgStyle: CSSProperties = natural
      ? { width: natural.w * scale, height: natural.h * scale, transform: turn ? `rotate(${turn}deg)` : undefined }
      : // until it has loaded and its size is known: tiny and invisible, so it adds no scrollbars and
        // the view does not jump from 100% to the fitted size
        { width: 1, height: 1, opacity: 0 };
    content = (
      <div className={DOCUMENT_VIEWER_STAGE}>
        <div className="flex shrink-0 items-center justify-center" style={natural ? { width: boxW * scale, height: boxH * scale } : undefined}>
          <img
            key={fileKey}
            src={src}
            alt={file.alt ?? name}
            draggable={false}
            onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth || 1, h: e.currentTarget.naturalHeight || 1 })}
            onError={() => setFailed(true)}
            {...slot('image', DOCUMENT_VIEWER_IMAGE, imgStyle)}
          />
        </div>
        {!natural && loader}
      </div>
    );
  } else if (kind === 'pdf' && pdfRead === undefined)
    content = (
      <div className={DOCUMENT_VIEWER_STAGE} aria-busy="true">
        {loader}
      </div>
    );
  else if (kind === 'pdf' && pdfRead === 'failed') content = fallback(locale.loadError);
  else if (kind === 'pdf' && !pdfOk) content = fallback(locale.noPreview);
  else if (kind === 'pdf' || kind === 'text') {
    // text files get a sandbox: a page served as text/html must not run script as the app.
    // PDFs stay unsandboxed, the browser's PDF viewer does not load inside one (blob:/data: ones were checked above).
    content = <iframe key={fileKey} src={src} title={name} sandbox={kind === 'text' ? '' : undefined} {...slot('frame', DOCUMENT_VIEWER_FRAME)} />;
  } else content = fallback(locale.noPreview);

  const many = files.length > 1;
  const size = file?.size !== undefined ? formatFileSize(file.size) : '';

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label={locale.label}
      {...rest}
      {...slot('root', documentViewerRootClass(bordered && !full), { height: full ? '100%' : height })}
    >
      {show && (
        <div role="toolbar" aria-label={locale.toolbar} onKeyDown={onToolbarKey} {...slot('toolbar', DOCUMENT_VIEWER_TOOLBAR)}>
          {many && (
            <>
              {tool(locale.previous, <icons.ChevronLeft aria-hidden="true" />, () => choose(index - 1), index === 0 ? locale.firstFile : undefined)}
              <span className={DOCUMENT_VIEWER_META} aria-live="polite">
                {locale.position(index + 1, files.length)}
              </span>
              {tool(locale.next, <icons.ChevronRight aria-hidden="true" />, () => choose(index + 1), index === files.length - 1 ? locale.lastFile : undefined)}
            </>
          )}
          <div {...slot('title', DOCUMENT_VIEWER_TITLE)}>
            {file && <span className="shrink-0 text-ink/55 dark:text-ink-dark/60">{kindIcon(kind, 16)}</span>}
            <span className={DOCUMENT_VIEWER_NAME} title={name}>
              {name}
            </span>
            {size && <span className={DOCUMENT_VIEWER_META}>{size}</span>}
          </div>
          <div {...slot('actions', DOCUMENT_VIEWER_ACTIONS)}>
            {isImage && show.zoom && (
              <>
                {tool(locale.zoomOut, <icons.ZoomOut aria-hidden="true" />, () => zoomTo(nextZoom(scale, -1)), scale <= 0.25 + 1e-6 ? locale.zoomOutLimit : undefined)}
                <button
                  type="button"
                  className={`${DOCUMENT_VIEWER_ZOOM} cursor-pointer rounded-sm hover:text-ink focus-visible:outline-2 focus-visible:outline-primary dark:hover:text-ink-dark`}
                  onClick={() => zoomTo(null)}
                  // the name starts with the percent that is shown, so voice control finds it by what it says
                  aria-label={natural || zoom !== null ? locale.zoomLabel(Math.round(scale * 100)) : locale.fit}
                >
                  {/* hidden until the picture has loaded: its fitted size is not known yet */}
                  <span className={natural || zoom !== null ? undefined : 'invisible'}>{Math.round(scale * 100)}%</span>
                </button>
                {tool(locale.zoomIn, <icons.ZoomIn aria-hidden="true" />, () => zoomTo(nextZoom(scale, 1)), scale >= 4 - 1e-6 ? locale.zoomInLimit : undefined)}
                <span className="sr-only" aria-live="polite">
                  {zoomSaid}
                </span>
              </>
            )}
            {isImage && show.rotate && tool(locale.rotate, <icons.RotateCw aria-hidden="true" />, () => setTurn((t) => (t + 90) % 360))}
            {isImage && (show.zoom || show.rotate) && <span className={DOCUMENT_VIEWER_SEP} aria-hidden="true" />}
            {file && linkable && show.download && (
              <Tooltip title={locale.download}>
                <Button type="text" size="small" icon={<icons.Download aria-hidden="true" />} aria-label={locale.download} href={file.url} download={name} />
              </Tooltip>
            )}
            {file && dataDownload && show.download && tool(locale.download, <icons.Download aria-hidden="true" />, saveData)}
            {file && openable && show.open && (
              <Tooltip title={locale.open}>
                <Button type="text" size="small" icon={<icons.ExternalLink aria-hidden="true" />} aria-label={locale.open} href={file.url} target="_blank" rel="noopener noreferrer" />
              </Tooltip>
            )}
            {canFull && show.fullscreen && tool(full ? locale.exitFullscreen : locale.fullscreen, full ? <icons.Minimize aria-hidden="true" /> : <icons.Maximize aria-hidden="true" />, toggleFull)}
            {extra}
          </div>
        </div>
      )}
      {many && (
        <div role="tablist" aria-label={locale.files} onKeyDown={onTabsKey} {...slot('tabs', DOCUMENT_VIEWER_TABS)}>
          {files.map((f, i) => {
            const k = documentKind({ type: f.type, name: f.name, url: f.url });
            const active = i === index;
            return (
              <button
                key={keyOf(f)}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`${id}-tab-${i}`}
                aria-selected={active}
                aria-controls={`${id}-panel`}
                tabIndex={active ? 0 : -1}
                onClick={() => choose(i)}
                {...slot('tab', documentViewerTabClass(active))}
              >
                <span className="shrink-0 opacity-70">{kindIcon(k, 14)}</span>
                <span className={DOCUMENT_VIEWER_TAB_NAME}>{f.name || fileNameOf(f.url)}</span>
              </button>
            );
          })}
        </div>
      )}
      <div
        ref={bodyRef}
        id={`${id}-panel`}
        role={many ? 'tabpanel' : isImage ? 'group' : undefined}
        aria-labelledby={many ? `${id}-tab-${index}` : undefined}
        aria-label={!many && isImage ? name : undefined}
        tabIndex={isImage ? 0 : undefined}
        {...slot('body', DOCUMENT_VIEWER_BODY)}
      >
        {content}
      </div>
    </div>
  );
}
