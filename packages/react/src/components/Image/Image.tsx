import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Download, Eye, Image as ImageIcon, RotateCcw, X, createIcon } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useOverlay, usePresence } from '../../lib/overlay.ts';
import { clampOffset, panOffset, rotatedSize, stepIndex, stepScale, transformOf, zoomAt } from '@klaveriuzent/essential-ui-core/Image/imageUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import type { PartClassNames, PartProps, PartStyles, Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { CSSProperties, ImgHTMLAttributes, KeyboardEvent, PointerEvent, ReactNode, SyntheticEvent } from 'react';

/** Parts of an Image (classNames / styles keys; data-slot="image-<part>"). */
export type ImagePart = 'root' | 'img' | 'placeholder' | 'error' | 'mask' | 'preview' | 'toolbar';

/** Parts of the shared preview of an Image.PreviewGroup. */
export type ImagePreviewGroupPart = 'preview' | 'toolbar';

/** Preview settings of one Image. */
export interface ImagePreviewConfig {
  /** Another image (e.g. high resolution) for the preview */
  src?: string;
  /** Preview open (controlled) */
  open?: boolean;
  /** Called when the preview opens or closes */
  onOpenChange?: (open: boolean) => void;
  /** A download button in the preview */
  download?: boolean;
  /** Own content of the hover layer (default an eye icon and "Preview") */
  mask?: ReactNode;
  /** Name of the preview button and the preview image when alt is empty ("" marks a decorative image, which gets no preview unless preview is set on purpose) */
  label?: string;
}

/** Preview settings of an Image.PreviewGroup. */
export interface ImagePreviewGroupConfig {
  /** Preview open (controlled) */
  open?: boolean;
  /** Called when the preview opens or closes */
  onOpenChange?: (open: boolean) => void;
  /** Index of the shown image (controlled) */
  current?: number;
  /** Called when another image is shown */
  onChange?: (current: number) => void;
  /** Wrap around from the last image to the first */
  loop?: boolean;
  /** A download button in the preview */
  download?: boolean;
}

/** One image of an Image.PreviewGroup's items. */
export interface ImagePreviewItem {
  /** Image address */
  src: string;
  /** Alternative text, also the caption */
  alt?: string;
}

export interface ImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt' | 'width' | 'height' | 'placeholder' | 'className' | 'style'>,
    PartProps<ImagePart> {
  /** Image address */
  src?: string;
  /** Alternative text, required: describe the picture, or pass "" for a decorative image (it then gets no preview unless preview is set on purpose) */
  alt: string;
  /** Width of the image box */
  width?: number | string;
  /** Height of the image box */
  height?: number | string;
  /** Image shown when src fails to load */
  fallback?: string;
  /** true: a pulsing grey box while loading; a node: your own; false: none. @default true */
  placeholder?: boolean | ReactNode;
  /** false turns the preview off. src: another image (e.g. high resolution) for the preview; open / onOpenChange: controlled; download: a download button; mask: own content of the hover layer. @default true */
  preview?: boolean | ImagePreviewConfig;
  /** Outer box class (e.g. rounded-lg, aspect-square); same as classNames.root */
  rootClassName?: string;
  /** Outer box style; same as styles.root */
  rootStyle?: CSSProperties;
  /** Class of the <img> (not the outer box) */
  className?: string;
  /** Style of the <img> (not the outer box) */
  style?: CSSProperties;
  /** Texts: preview, previewOf(name), dialog, close, previous, next, zoomIn, zoomOut, rotateLeft, rotateRight, flipHorizontal, flipVertical, panLeft, panRight, panUp, panDown, reset, download, error, retry, counter(i, n) */
  locale?: ComponentLocaleProp<'Image'>;
}

export interface ImagePreviewGroupProps {
  /** Images inside share one preview with a counter and previous / next (left / right arrows too) */
  children?: ReactNode;
  /** Images to preview instead of (or without) child Images */
  items?: ImagePreviewItem[];
  /** open / onOpenChange, current / onChange (index), loop (wrap around), download */
  preview?: ImagePreviewGroupConfig;
  /** Texts, same as Image */
  locale?: ComponentLocaleProp<'Image'>;
  /** Class of the shared preview: preview (full screen), toolbar */
  classNames?: PartClassNames<ImagePreviewGroupPart>;
  /** Style of the shared preview: preview (full screen), toolbar */
  styles?: PartStyles<ImagePreviewGroupPart>;
}

/** An image the preview shows. */
interface PreviewEntry {
  src?: string;
  alt?: string;
  download?: boolean;
}

/** Zoom, pan, rotation and flips of the preview image. */
interface PreviewView {
  scale: number;
  x: number;
  y: number;
  rotate: number;
  flipX: boolean;
  flipY: boolean;
}

interface ImagePreviewProps {
  open: boolean;
  onClose?: () => void;
  items: PreviewEntry[];
  index: number;
  onIndexChange?: (index: number) => void;
  loop?: boolean;
  download?: boolean;
  locale: ComponentLocale<'Image'>;
  zIndex?: number;
  slot?: Slot<ImagePart>;
}

/** What Image.PreviewGroup gives its images. */
interface GroupValue {
  register(id: string, item: PreviewEntry): () => void;
  open(id: string): void;
}

const ZoomIn = createIcon('ZoomIn', [['circle', { cx: '11', cy: '11', r: '8' }], ['path', { d: 'm21 21-4.35-4.35' }], ['path', { d: 'M11 8v6' }], ['path', { d: 'M8 11h6' }]]);
const ZoomOut = createIcon('ZoomOut', [['circle', { cx: '11', cy: '11', r: '8' }], ['path', { d: 'm21 21-4.35-4.35' }], ['path', { d: 'M8 11h6' }]]);
const RotateCw = createIcon('RotateCw', [['path', { d: 'M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8' }], ['path', { d: 'M21 3v5h-5' }]]);
const FlipHorizontal = createIcon('FlipHorizontal', [
  ['path', { d: 'm3 7 5 5-5 5V7' }],
  ['path', { d: 'm21 7-5 5 5 5V7' }],
  ['path', { d: 'M12 20v2' }],
  ['path', { d: 'M12 14v2' }],
  ['path', { d: 'M12 8v2' }],
  ['path', { d: 'M12 2v2' }],
]);
const FlipVertical = createIcon('FlipVertical', [
  ['path', { d: 'm17 3-5 5-5-5h10' }],
  ['path', { d: 'm17 21-5-5-5 5h10' }],
  ['path', { d: 'M4 12H2' }],
  ['path', { d: 'M10 12H8' }],
  ['path', { d: 'M16 12h-2' }],
  ['path', { d: 'M22 12h-2' }],
]);

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Download, Eye, FlipHorizontal, FlipVertical, Image: ImageIcon, RotateCcw, RotateCw, X, ZoomIn, ZoomOut };

const DEFAULT_LOCALE: ComponentLocale<'Image'> = {
  preview: 'Preview',
  dialog: 'Image preview',
  toolbar: 'Image tools',
  close: 'Close',
  previous: 'Previous image',
  next: 'Next image',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  rotateLeft: 'Rotate left',
  rotateRight: 'Rotate right',
  flipHorizontal: 'Flip horizontally',
  flipVertical: 'Flip vertically',
  reset: 'Reset',
  download: 'Download',
  error: 'Image failed to load',
  retry: 'Try again',
  counter: (i, n) => `Image ${i} of ${n}`,
  previewOf: (name) => `View preview of ${name}`,
  panLeft: 'Pan left',
  panRight: 'Pan right',
  panUp: 'Pan up',
  panDown: 'Pan down',
};

// developer warnings, once per message per page
const warned = new Set<string>();
function warnOnce(message: string) {
  if (warned.has(message) || typeof console === 'undefined') return;
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;
  if (env === 'production') return;
  warned.add(message);
  console.warn(`essential-ui Image: ${message}`);
}

const START: PreviewView = { scale: 1, x: 0, y: 0, rotate: 0, flipX: false, flipY: false };
const NO_PARTS = slots<ImagePart>('image');

/** Set by Image.PreviewGroup: its images open one shared preview. */
const GroupContext = createContext<GroupValue | null>(null);

/** Full-screen viewer: zoom (buttons, wheel, double-click), pan, rotate, flip, and prev / next for groups. */
function ImagePreview({ open, onClose, items, index, onIndexChange, loop = false, download = false, locale, zIndex = 1080, slot = NO_PARTS }: ImagePreviewProps) {
  const { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Download, FlipHorizontal, FlipVertical, RotateCcw, RotateCw, X, ZoomIn, ZoomOut } = useIcons(ICONS);
  const { mounted, visible } = usePresence(open);
  const panelRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const [view, setView] = useState(START);
  const viewRef = useRef(view);
  viewRef.current = view;
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [drag, setDrag] = useState<{ x: number; y: number; ox: number; oy: number; moved: boolean; onImage: boolean } | null>(null);
  useOverlay(open, { onEscape: onClose, panelRef });

  const item = items[index] ?? items[0];
  const count = items.length;

  // a new image (or reopening) starts from the plain view
  useEffect(() => {
    setView(START);
    setLoaded(false);
    setFailed(false);
  }, [index, open]);

  /** View with the offset kept on screen for its scale and rotation. */
  const clamp = useCallback((next: PreviewView): PreviewView => {
    const img = imgRef.current;
    const stage = stageRef.current;
    if (!img || !stage) return next;
    const box = rotatedSize(img.offsetWidth, img.offsetHeight, next.rotate);
    return { ...next, ...clampOffset(next, box, next.scale, { width: stage.clientWidth, height: stage.clientHeight }) };
  }, []);

  const pointOf = (e: { clientX: number; clientY: number }) => {
    const stage = stageRef.current;
    if (!stage) return { x: 0, y: 0 };
    const r = stage.getBoundingClientRect();
    return { x: e.clientX - (r.left + r.width / 2), y: e.clientY - (r.top + r.height / 2) };
  };

  const zoom = (direction: number, point?: { x: number; y: number }) => setView((v) => clamp({ ...v, ...zoomAt(v, stepScale(v.scale, direction), point) }));
  const rotate = (deg: number) => setView((v) => clamp({ ...v, rotate: v.rotate + deg }));
  const go = (step: number) => {
    const next = stepIndex(index, step, count, loop);
    // the side button at the end gets disabled: keep the focus in the dialog on the other one
    const active = typeof document !== 'undefined' ? document.activeElement : null;
    if (!loop && next === 0 && active === prevRef.current) nextRef.current?.focus();
    if (!loop && next === count - 1 && active === nextRef.current) prevRef.current?.focus();
    onIndexChange?.(next);
  };
  /** One pan step (10% of the stage) without dragging: keyboard arrows and the pan buttons. */
  const pan = (dx: number, dy: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    setView((v) => clamp({ ...v, ...panOffset(v, dx, dy, { width: stage.clientWidth, height: stage.clientHeight }) }));
  };

  // a focused control that disappears (pan buttons after zooming out, retry) must not drop the focus to the page
  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const panel = panelRef.current;
    if (panel && (document.activeElement === document.body || document.activeElement === null)) panel.focus();
  }, [open, view.scale, index, failed]);

  // the wheel listener must not be passive, so it can stop the page from scrolling
  useEffect(() => {
    const stage = stageRef.current;
    if (!mounted || !stage) return undefined;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const v = viewRef.current;
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      setView(clamp({ ...v, ...zoomAt(v, v.scale * factor, pointOf(e)) }));
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [mounted, clamp]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest?.('input, textarea')) return;
    // zoomed in: the arrows pan; PageUp / PageDown (and the arrows when not zoomed) step through a group
    const panning = viewRef.current.scale > 1;
    const keys: Record<string, () => void> = {
      ArrowLeft: () => (panning ? pan(-1, 0) : go(-1)),
      ArrowRight: () => (panning ? pan(1, 0) : go(1)),
      ArrowUp: () => pan(0, -1),
      ArrowDown: () => pan(0, 1),
      PageUp: () => go(-1),
      PageDown: () => go(1),
      '+': () => zoom(1),
      '=': () => zoom(1),
      '-': () => zoom(-1),
      0: () => setView(START),
    };
    if (!panning && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) return;
    if (count < 2 && (e.key === 'PageUp' || e.key === 'PageDown' || (!panning && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')))) return;
    if (!keys[e.key]) return;
    e.preventDefault();
    keys[e.key]();
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    setDrag({ x: e.clientX, y: e.clientY, ox: view.x, oy: view.y, moved: false, onImage: e.target === imgRef.current });
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 4) return;
    if (!drag.moved) setDrag({ ...drag, moved: true });
    setView((v) => clamp({ ...v, x: drag.ox + dx, y: drag.oy + dy }));
  };
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag;
    setDrag(null);
    // a plain click on the dark area around the image closes the preview
    if (d && !d.moved && !d.onImage && e.type === 'pointerup') onClose?.();
  };

  if (!mounted || !item || typeof document === 'undefined') return null; // server render: portal needs document.body

  const toolButton =
    'flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/15 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent aria-disabled:cursor-not-allowed aria-disabled:opacity-35 aria-disabled:hover:bg-transparent [&_svg]:size-[18px]';
  const sideButton =
    'absolute top-1/2 z-10 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-0 [&_svg]:size-6';
  const zoomed = view.scale > 1;

  const tools: { label: string; icon: ReactNode; run: () => void; disabled?: boolean; pressed?: boolean }[] = [
    { label: locale.flipVertical, icon: <FlipVertical />, run: () => setView((v) => ({ ...v, flipY: !v.flipY })), pressed: view.flipY },
    { label: locale.flipHorizontal, icon: <FlipHorizontal />, run: () => setView((v) => ({ ...v, flipX: !v.flipX })), pressed: view.flipX },
    { label: locale.rotateLeft, icon: <RotateCcw />, run: () => rotate(-90) },
    { label: locale.rotateRight, icon: <RotateCw />, run: () => rotate(90) },
    { label: locale.zoomOut, icon: <ZoomOut />, run: () => zoom(-1), disabled: view.scale <= 0.25 },
    { label: locale.zoomIn, icon: <ZoomIn />, run: () => zoom(1), disabled: view.scale >= 8 },
  ];
  // zoomed in: buttons pan the image too, so it never needs dragging
  if (zoomed) {
    tools.push(
      { label: locale.panLeft, icon: <ChevronLeft />, run: () => pan(-1, 0) },
      { label: locale.panUp, icon: <ChevronUp />, run: () => pan(0, -1) },
      { label: locale.panDown, icon: <ChevronDown />, run: () => pan(0, 1) },
      { label: locale.panRight, icon: <ChevronRight />, run: () => pan(1, 0) }
    );
  }
  const retry = () => {
    setFailed(false);
    setLoaded(false);
    setAttempt((a) => a + 1);
    panelRef.current?.focus();
  };

  return createPortal(
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      // named after the picture, so it says which one is open
      aria-label={item.alt ? `${locale.dialog}: ${item.alt}` : locale.dialog}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      {...slot('preview', cx('fixed inset-0 text-white outline-none transition-opacity duration-200 motion-reduce:transition-none', visible ? 'opacity-100 starting:opacity-0' : 'opacity-0'), { zIndex })}
    >
      <div aria-hidden="true" className="absolute inset-0 bg-black/85" />

      <div
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={(e) => setView((v) => (v.scale > 1 ? clamp({ ...v, scale: 1, x: 0, y: 0 }) : clamp({ ...v, ...zoomAt(v, 2, pointOf(e)) })))}
        className={cx('absolute inset-x-0 top-14 bottom-20 flex touch-none items-center justify-center overflow-hidden select-none', zoomed ? (drag?.moved ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default')}
      >
        {!loaded && !failed && <span className="absolute size-8 animate-spin rounded-full border-2 border-white/25 border-t-white motion-reduce:animate-none" aria-hidden="true" />}
        {failed ? (
          <span role="alert" className="flex flex-col items-center gap-3 px-4 text-center text-sm text-white/85">
            <span>{item.alt ? `${locale.error}: ${item.alt}` : locale.error}</span>
            <button type="button" onClick={retry} className="h-11 cursor-pointer rounded-full bg-white/15 px-5 font-medium text-white transition-colors hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none">
              {locale.retry}
            </button>
          </span>
        ) : (
        <img
          ref={imgRef}
          key={`${item.src}-${attempt}`}
          src={item.src}
          alt={item.alt ?? ''}
          draggable={false}
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(true);
            setFailed(true);
          }}
          style={{ transform: transformOf(view) }}
          className={cx(
            'max-h-full max-w-[calc(100vw-120px)] object-contain shadow-2xl motion-reduce:transition-none',
            drag?.moved ? 'transition-none' : 'transition-transform duration-200',
            loaded ? 'opacity-100' : 'opacity-0'
          )}
        />
        )}
      </div>

      {/* top bar: caption, counter, close */}
      <div className="absolute inset-x-0 top-0 flex min-h-14 items-start gap-3 px-4 py-2">
        {/* a long caption wraps (and scrolls past a quarter of the screen) on a dark strip, so it stays readable over the picture */}
        <span className="max-h-[25vh] min-w-0 flex-1 self-center overflow-y-auto text-sm break-words text-white/80">
          {item.alt && <span className="rounded bg-black/50 box-decoration-clone px-1.5 py-0.5">{item.alt}</span>}
        </span>
        {count > 1 && (
          <span className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-sm tabular-nums" aria-hidden="true">
            {locale.counter(index + 1, count)}
          </span>
        )}
        {/* read once per image: "Image 2 of 5: caption" */}
        {count > 1 && (
          <span className="sr-only" aria-live="polite">
            {item.alt ? `${locale.counter(index + 1, count)}: ${item.alt}` : locale.counter(index + 1, count)}
          </span>
        )}
        <span className="flex shrink-0 justify-end sm:flex-1">
          <button type="button" aria-label={locale.close} title={locale.close} onClick={onClose} className={toolButton}>
            <X />
          </button>
        </span>
      </div>

      {count > 1 && (
        <>
          <button ref={prevRef} type="button" aria-label={locale.previous} title={locale.previous} disabled={!loop && index === 0} onClick={() => go(-1)} className={cx(sideButton, 'left-4')}>
            <ChevronLeft />
          </button>
          <button ref={nextRef} type="button" aria-label={locale.next} title={locale.next} disabled={!loop && index === count - 1} onClick={() => go(1)} className={cx(sideButton, 'right-4')}>
            <ChevronRight />
          </button>
        </>
      )}

      {/* toolbar */}
      <div className="absolute inset-x-0 bottom-5 flex justify-center px-4">
        <div role="toolbar" aria-label={locale.toolbar} {...slot('toolbar', 'flex max-w-full flex-wrap items-center justify-center gap-0.5 rounded-3xl bg-white/10 px-2 py-1 backdrop-blur-md')}>
          {tools.map((t) => (
            // aria-disabled, not disabled: a zoom button reaching its limit keeps the focus
            <button key={t.label} type="button" aria-label={t.label} title={t.label} aria-pressed={t.pressed} aria-disabled={t.disabled || undefined} onClick={() => !t.disabled && t.run()} className={toolButton}>
              {t.icon}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setView(START)}
            title={locale.reset}
            aria-label={`${locale.reset} (${Math.round(view.scale * 100)}%)`}
            className="h-11 min-w-14 shrink-0 cursor-pointer rounded-full px-2 text-xs font-medium text-white/85 tabular-nums transition-colors hover:bg-white/15 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
          >
            {Math.round(view.scale * 100)}%
          </button>
          {download && (
            <a href={item.src} download={item.download ?? true} aria-label={locale.download} title={locale.download} className={toolButton}>
              <Download />
            </a>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

/** Controlled when `value` is set. */
function useMaybeControlled<T>(value: T | undefined, initial: T, onChange?: (v: T) => void): [T, (v: T) => void] {
  const [inner, setInner] = useState(initial);
  const controlled = value !== undefined;
  return [controlled ? value : inner, (v: T) => {
    if (!controlled) setInner(v);
    onChange?.(v);
  }];
}

/**
 * Picture with a loading placeholder, a fallback when it fails, and a full-screen preview on click.
 *
 * @param {string} src
 * @param {string} alt                      required; "" marks a decorative image (no preview unless preview is set)
 * @param {number|string} width / height
 * @param {string} fallback                 shown when src fails to load
 * @param {boolean|React.ReactNode} placeholder   true: grey pulse while loading (default); a node: your own
 * @param {boolean|{ src?, open?, onOpenChange?, download?, mask? }} preview   false turns the preview off; src
 *                                          shows a larger file in the preview than in the page; mask: own content
 *                                          of the hover layer (default an eye icon and "Preview")
 * @param {object} locale
 * @param {string} className / style        on the <img> itself (as before); rootClassName / rootStyle on the outer box
 * @param {object} classNames / styles      class / style per part: root, img, placeholder, error, mask (the hover
 *                                          layer), preview (the full-screen viewer), toolbar (data-slot="image-<part>")
 * Other props (loading, decoding, data-*, ...) go to the <img>.
 * Defaults for every Image can come from <ConfigProvider components={{ Image: {...} }}>.
 */
export default function Image(props: ImageProps) {
  const merged = useComponentProps('Image', props);
  const {
    src,
    alt: altProp,
    width,
    height,
    fallback,
    placeholder = true,
    preview = true,
    locale: localeProp,
    className,
    style,
    rootClassName,
    rootStyle,
    classNames,
    styles,
    onError,
    onLoad,
    ...imgProps
  } = merged;
  const alt = altProp ?? '';
  // the outer box is the root part; className / style keep reaching the <img> as they always did
  const slot = slots('image', { className: rootClassName, style: rootStyle, classNames, styles });
  const { Eye, Image: ImageIcon } = useIcons(ICONS);
  const locale = useComponentLocale('Image', DEFAULT_LOCALE, localeProp);
  const group = useContext(GroupContext);
  const [current, setCurrent] = useState(src);
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [prevSrc, setPrevSrc] = useState(src);
  const [attempt, setAttempt] = useState(0); // "Try again" remounts the <img> so the browser fetches src again
  const imgRef = useRef<HTMLImageElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  const id = useId();
  const options: ImagePreviewConfig = typeof preview === 'object' && preview !== null ? preview : {};
  // an empty alt marks a decorative image: no preview unless preview is set on purpose (then preview.label names it)
  const name = alt.trim() || options.label?.trim() || '';
  const previewOn = preview !== false && (alt.trim() !== '' || merged.preview !== undefined);
  if (altProp === undefined) warnOnce('alt is missing. Describe the picture, or pass alt="" for a decorative image (it then gets no preview).');
  else if (previewOn && !name) warnOnce('a preview needs a name: give alt, or preview.label when alt is empty.');
  const [open, setOpen] = useMaybeControlled(options.open, false, options.onOpenChange);

  // a new src starts loading again (reset while rendering, so a fast load is never overwritten)
  if (src !== prevSrc) {
    setPrevSrc(src);
    setCurrent(src);
    setStatus('loading');
  }

  // a cached image may have finished before React attached onLoad
  useLayoutEffect(() => {
    const img = imgRef.current;
    if (!img?.complete || !current) return;
    if (img.naturalWidth > 0) setStatus('loaded');
    else if (fallback && current !== fallback) setCurrent(fallback);
    else setStatus('error');
  }, [current, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  // after "Try again" the focus moves on to the preview button (loaded) or back to "Try again" (failed again)
  useEffect(() => {
    if (!refocus.current || status === 'loading') return;
    refocus.current = false;
    (status === 'error' ? retryRef.current : triggerRef.current)?.focus();
  }, [status]);

  // the fallback picture is not the described one: its alt says so, and it gets no preview
  const fellBack = !!fallback && current === fallback && src !== fallback;
  const previewSrc = options.src ?? src;
  const canPreview = previewOn && !fellBack && status === 'loaded';

  // register with the group so its preview can step through every image, in page order
  const register = group?.register;
  useLayoutEffect(() => {
    if (!register || !previewOn || fellBack) return undefined;
    return register(id, { src: previewSrc, alt: name, download: options.download });
  }, [register, id, previewSrc, name, previewOn, fellBack, options.download]);

  const retry = () => {
    refocus.current = true;
    setCurrent(src);
    setStatus('loading');
    setAttempt((a) => a + 1);
  };

  const onImgError = (e: SyntheticEvent<HTMLImageElement>) => {
    if (fallback && current !== fallback) {
      setCurrent(fallback);
      setStatus('loading');
    } else setStatus('error');
    onError?.(e);
  };

  return (
    <>
      <span {...slot('root', 'relative inline-block overflow-hidden align-middle', width !== undefined || height !== undefined ? { width, height } : undefined)}>
        <img
          key={attempt}
          ref={imgRef}
          src={current}
          alt={fellBack ? (alt ? `${locale.error}: ${alt}` : locale.error) : alt}
          width={width}
          height={height}
          onLoad={(e) => {
            setStatus('loaded');
            onLoad?.(e);
          }}
          onError={onImgError}
          {...imgProps}
          data-slot="image-img"
          className={tw(slot.cls('img', cx('block size-full object-cover transition-opacity duration-200 motion-reduce:transition-none', status === 'loaded' ? 'opacity-100' : 'opacity-0')), className)}
          style={style ? { ...slot.sty('img'), ...style } : slot.sty('img')}
        />
        {status === 'loading' &&
          placeholder !== false &&
          (placeholder === true ? (
            <span
              aria-hidden="true"
              {...slot('placeholder', 'absolute inset-0 flex animate-pulse items-center justify-center bg-skeleton text-ink/30 motion-reduce:animate-none dark:bg-skeleton-dark dark:text-ink-dark/65')}
            >
              <ImageIcon className="size-1/4 max-h-8 max-w-8" />
            </span>
          ) : (
            <span {...slot('placeholder', 'absolute inset-0')}>{placeholder}</span>
          ))}
        {status === 'error' && (
          <span {...slot('error', 'absolute inset-0 flex flex-col items-center justify-center gap-1 bg-page p-2 text-center text-xs text-ink/65 dark:bg-page-dark dark:text-ink-dark/65')}>
            <ImageIcon className="size-6" aria-hidden="true" />
            <span className="line-clamp-2">{alt ? `${locale.error}: ${alt}` : locale.error}</span>
            {src && (
              <button
                ref={retryRef}
                type="button"
                onClick={retry}
                className="min-h-6 cursor-pointer rounded px-2 font-medium text-primary-strong underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none dark:text-primary-light"
              >
                {locale.retry}
              </button>
            )}
          </span>
        )}
        {canPreview && (
          <button
            ref={triggerRef}
            type="button"
            aria-label={name ? locale.previewOf(name) : locale.preview}
            onClick={() => (group ? group.open(id) : setOpen(true))}
            {...slot(
              'mask',
              '@container absolute inset-0 flex cursor-zoom-in items-center justify-center gap-1.5 bg-black/60 text-sm font-medium text-white opacity-0 transition-opacity motion-reduce:transition-none outline-none hover:opacity-100 focus-visible:opacity-100 [&_svg]:size-4'
            )}
          >
            {options.mask ?? (
              <>
                <Eye />
                {/* a small thumbnail has room for the icon only; the button's aria-label says the rest */}
                <span className="hidden @min-[6rem]:inline">{locale.preview}</span>
              </>
            )}
          </button>
        )}
        {/* always visible (touch screens have no hover): the image opens a preview */}
        {canPreview && (
          <span aria-hidden="true" className="pointer-events-none absolute right-1 bottom-1 flex size-6 items-center justify-center rounded-full bg-black/60 text-white [&_svg]:size-3.5">
            <Eye />
          </span>
        )}
      </span>
      {!group && previewOn && !fellBack && (
        <ImagePreview open={open} onClose={() => setOpen(false)} items={[{ src: previewSrc, alt: name }]} index={0} download={!!options.download} locale={locale} slot={slot} />
      )}
    </>
  );
}

/**
 * Images that open one shared preview, with a counter and previous / next (arrow keys too).
 *
 * @param {{ src, alt? }[]} items   preview these instead of (or without) child Images
 * @param {{ open?, onOpenChange?, current?, onChange?, download?, loop? }} preview
 * @param {object} locale
 * @param {object} classNames / styles   class / style for the shared viewer: preview, toolbar
 */
function PreviewGroup(props: ImagePreviewGroupProps) {
  const { items: itemsProp, preview = {}, locale: localeProp, classNames, styles, children } = useComponentProps('Image.PreviewGroup', props);
  const slot = slots<ImagePart>('image', { classNames, styles });
  const locale = useComponentLocale('Image', DEFAULT_LOCALE, localeProp);
  const registry = useRef(new Map<string, PreviewEntry>()); // id -> { src, alt }, in mount order
  const [, bump] = useState(0);
  const [open, setOpen] = useMaybeControlled(preview.open, false, preview.onOpenChange);
  const [current, setCurrent] = useMaybeControlled(preview.current, 0, preview.onChange);

  const register = useCallback((id: string, item: PreviewEntry) => {
    registry.current.set(id, item);
    bump((n) => n + 1);
    return () => {
      registry.current.delete(id);
      bump((n) => n + 1);
    };
  }, []);

  const openAt = useCallback(
    (id: string) => {
      setCurrent([...registry.current.keys()].indexOf(id));
      setOpen(true);
    },
    [setCurrent, setOpen]
  );

  const items = itemsProp ?? [...registry.current.values()];
  return (
    <GroupContext.Provider value={{ register, open: openAt }}>
      {children}
      <ImagePreview
        open={open}
        onClose={() => setOpen(false)}
        items={items}
        index={Math.min(current, Math.max(0, items.length - 1))}
        onIndexChange={setCurrent}
        loop={!!preview.loop}
        download={!!preview.download}
        locale={locale}
        slot={slot}
      />
    </GroupContext.Provider>
  );
}

Image.PreviewGroup = PreviewGroup;
