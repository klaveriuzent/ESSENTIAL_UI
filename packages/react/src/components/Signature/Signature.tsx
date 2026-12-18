import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { RotateCcw, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { FieldBaseProps } from '../Input/Input.tsx';
import type { HTMLAttributes, PointerEvent, ReactNode } from 'react';

/** Parts of a Signature (classNames / styles keys; data-slot="signature-<part>"). */
export type SignaturePart = 'root' | 'canvas' | 'line' | 'placeholder' | 'toolbar' | 'undo' | 'clear';

export interface SignatureProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'className' | 'style' | 'placeholder' | 'children'>,
    Omit<FieldBaseProps, 'size' | 'variant'>,
    PartProps<SignaturePart> {
  /** PNG image (data URL); an earlier signature shows as an image; null = empty */
  value?: string | null;
  /** Image at the start (uncontrolled). @default null */
  defaultValue?: string | null;
  /** After every stroke; null after clearing */
  onChange?: (dataUrl: string | null) => void;
  /** Height in px (the width follows the container). @default 160 */
  height?: number;
  /** Ink color. @default '#1f2937' */
  penColor?: string;
  /** Ink width. @default 2.5 */
  strokeWidth?: number;
  /** Text on the empty pad. @default 'Sign here' */
  placeholder?: ReactNode;
  /** Clear button. @default true */
  allowClear?: boolean;
  /** Cannot be drawn on, but stays readable. @default false */
  readOnly?: boolean;
  /** Button texts and screen reader label */
  locale?: ComponentLocaleProp<'Signature'>;
}

interface Point {
  x: number;
  y: number;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { RotateCcw, X };

const DEFAULT_LOCALE = { clear: 'Clear', undo: 'Undo', label: 'Signature pad', placeholder: 'Sign here' };

/** Smooth path through the points: straight segments joined by quadratic curves at their midpoints. */
function drawStroke(ctx: CanvasRenderingContext2D, points: Point[]) {
  if (!points.length) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  if (points.length === 1) {
    ctx.lineTo(points[0].x + 0.1, points[0].y + 0.1); // a tap leaves a dot
  } else {
    for (let i = 1; i < points.length - 1; i++) {
      const mid = { x: (points[i].x + points[i + 1].x) / 2, y: (points[i].y + points[i + 1].y) / 2 };
      ctx.quadraticCurveTo(points[i].x, points[i].y, mid.x, mid.y);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);
  }
  ctx.stroke();
}

/**
 * Signature pad: sign with a mouse, finger or pen. The value is a PNG data URL (or null when empty),
 * so it works inside Form.Item and can be sent to the server as is. The pad always looks like white
 * paper with dark ink, also in dark mode, so the saved image reads well when printed.
 *
 * @param {string|null} value / defaultValue   PNG data URL; an existing signature is shown as an image
 * @param {(dataUrl: string|null) => void} onChange   after every stroke, and null after clearing
 * @param {number} height              px, default 160 (the width follows the container)
 * @param {string} penColor            default '#1f2937'
 * @param {number} strokeWidth         default 2.5
 * @param {React.ReactNode} placeholder   text on the empty pad, default 'Sign here'
 * @param {boolean} allowClear         clear button, default true
 * @param {boolean} disabled / readOnly
 * @param {object} locale              { clear, undo, label }
 * @param {object} classNames / styles   class / style per part: root, canvas, line (the dashed signing
 *                                     line), placeholder, toolbar, undo, clear
 * Other props (aria-*, data-*, ...) reach the root. Defaults for every Signature can come from
 * <ConfigProvider components={{ Signature: {...} }}>.
 */
export default function Signature(props: SignatureProps) {
  const {
    value: valueProp,
    defaultValue = null,
    onChange,
    height = 160,
    penColor = '#1f2937',
    strokeWidth = 2.5,
    placeholder: placeholderProp,
    allowClear = true,
    disabled: _disabled,
    readOnly = false,
    status: statusProp,
    id: idProp,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest
  } = useComponentProps('Signature', props);
  const { RotateCcw, X } = useIcons(ICONS);
  const preset = useFieldPreset('Signature');
  const { disabled, status, id } = useFieldProps({ disabled: props.disabled, status: statusProp, id: idProp, preset });
  const slot = slots('signature', { className, style, classNames, styles });
  const [value, setValue] = useControlled<string | null>(valueProp, defaultValue);
  const text = useComponentLocale('Signature', DEFAULT_LOCALE, localeProp);
  const placeholder = placeholderProp ?? text.placeholder;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Point[][]>([]); // strokes drawn in this session, in CSS pixels
  const drawing = useRef<Point[] | null>(null);
  const lastEmitted = useRef<string | null | undefined>(undefined);
  const before = useRef<string | null>(null); // the value before the first stroke of this session (undo goes back to it)
  const [drawn, setDrawn] = useState(false); // strokes of this session exist (undo has something to take back)
  const [width, setWidth] = useState(0);
  const [hasInk, setHasInk] = useState(!!value);
  const drawId = useRef(0); // counts redraws: an image that finishes loading after a newer redraw is left out
  const locked = disabled || readOnly;

  // the canvas follows the container's width; strokes are kept as points so a resize redraws them
  useLayoutEffect(() => {
    const el = canvasRef.current?.parentElement;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const redraw = () => {
    const canvas = canvasRef.current;
    const id = ++drawId.current;
    if (!canvas || !width) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = penColor;
    ctx.lineWidth = strokeWidth;
    if (strokes.current.length) {
      strokes.current.forEach((s) => drawStroke(ctx, s));
    } else if (value) {
      // a signature from outside (e.g. saved earlier): show the image, scaled to fit
      const img = new Image();
      img.onload = () => {
        if (id !== drawId.current) return; // the value changed (or ink was drawn) while this image loaded
        const scale = Math.min(width / img.width, height / img.height, 1);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);
      };
      img.src = value;
    }
  };

  // redraw on size change, and when a new value arrives from outside (not the one just emitted)
  useEffect(() => {
    if (value !== lastEmitted.current) {
      strokes.current = [];
      setDrawn(false);
      setHasInk(!!value);
    }
    redraw();
  }, [width, height, value, penColor, strokeWidth]); // eslint-disable-line react-hooks/exhaustive-deps -- redraw reads the latest props

  const emit = (next: string | null) => {
    lastEmitted.current = next;
    setValue(next);
    onChange?.(next);
  };

  // the canvas is mounted while its pointer events and buttons run
  const canvas = () => canvasRef.current!;
  const pointAt = (e: PointerEvent<HTMLCanvasElement>): Point => {
    const r = canvas().getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    if (locked || e.button > 0) return;
    e.preventDefault();
    canvas().setPointerCapture?.(e.pointerId);
    // signing over an image from outside starts a fresh signature
    if (!strokes.current.length) {
      before.current = value ?? null;
      if (value) redrawEmpty();
    }
    drawing.current = [pointAt(e)];
    strokes.current.push(drawing.current);
    setHasInk(true);
    setDrawn(true);
    redraw();
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    drawing.current.push(pointAt(e));
    redraw();
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = null;
    emit(canvas().toDataURL('image/png'));
  };
  const redrawEmpty = () => {
    const ctx = canvas().getContext('2d');
    ctx?.clearRect(0, 0, width, height);
  };

  const clear = () => {
    strokes.current = [];
    setDrawn(false);
    setHasInk(false);
    emit(null);
    redraw();
  };
  const undo = () => {
    if (!strokes.current.length) return;
    strokes.current = strokes.current.slice(0, -1);
    if (!strokes.current.length) {
      // back to what was there before signing: empty, or the signature from outside
      setDrawn(false);
      setHasInk(!!before.current);
      emit(before.current); // the new value redraws the pad (effect above)
      return;
    }
    redraw();
    emit(canvas().toDataURL('image/png'));
  };

  const empty = !hasInk;
  return (
    <div
      {...rest}
      {...slot(
        'root',
        cx(
          'group/field relative w-full overflow-hidden rounded-md border bg-white transition-colors',
          status === 'error' ? 'border-danger' : status === 'warning' ? 'border-warning' : 'border-line dark:border-line-dark',
          locked ? 'cursor-not-allowed' : 'cursor-crosshair',
          disabled && 'opacity-60'
        ),
        { height }
      )}
    >
      <canvas
        ref={canvasRef}
        id={id}
        role="img"
        aria-label={empty ? `${text.label}: ${typeof placeholder === 'string' ? placeholder : ''}` : text.label}
        aria-invalid={status === 'error' || undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        {...slot('canvas', 'block touch-none select-none', { width: '100%', height })}
      />
      {/* signing line and placeholder, like on paper */}
      <span aria-hidden="true" {...slot('line', 'pointer-events-none absolute inset-x-6 bottom-9 border-b border-dashed border-gray-300')} />
      {empty && (
        <span aria-hidden="true" {...slot('placeholder', 'pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs text-gray-400')}>
          {placeholder}
        </span>
      )}
      {!locked && !empty && (
        <span {...slot('toolbar', 'absolute top-2 right-2 flex gap-1')}>
          {/* undo takes back strokes of this session only; a signature from outside has none */}
          {drawn && (
          <button
            type="button"
            onClick={undo}
            aria-label={text.undo}
            title={text.undo}
            {...slot('undo', 'flex size-7 cursor-pointer items-center justify-center rounded-md bg-white/90 text-gray-500 shadow-xs ring-1 ring-black/10 hover:text-gray-900 [&_svg]:size-3.5')}
          >
            <RotateCcw />
          </button>
          )}
          {allowClear && (
            <button
              type="button"
              onClick={clear}
              aria-label={text.clear}
              title={text.clear}
              {...slot('clear', 'flex size-7 cursor-pointer items-center justify-center rounded-md bg-white/90 text-gray-500 shadow-xs ring-1 ring-black/10 hover:text-danger [&_svg]:size-3.5')}
            >
              <X />
            </button>
          )}
        </span>
      )}
    </div>
  );
}
