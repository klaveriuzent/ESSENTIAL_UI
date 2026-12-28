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
import type { ChangeEvent, HTMLAttributes, PointerEvent, ReactNode } from 'react';

/** Parts of a Signature (classNames / styles keys; data-slot="signature-<part>"). */
export type SignaturePart = 'root' | 'canvas' | 'line' | 'placeholder' | 'toolbar' | 'undo' | 'clear' | 'switch' | 'input' | 'undo-clear';

export interface SignatureProps
  extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'className' | 'style' | 'placeholder' | 'children'>,
    Omit<FieldBaseProps, 'size' | 'variant'>,
    PartProps<SignaturePart> {
  /** PNG image (data URL); an earlier signature shows as an image; null = empty */
  value?: string | null;
  /** Image at the start (uncontrolled). @default null */
  defaultValue?: string | null;
  /** After every stroke or typed change; null after clearing */
  onChange?: (dataUrl: string | null) => void;
  /** Height in px (the width follows the container). @default 160 */
  height?: number;
  /** Ink color; keep a contrast of at least 4.5:1 against white. @default '#1f2937' */
  penColor?: string;
  /** Ink width. @default 2.5 */
  strokeWidth?: number;
  /** Text on the empty pad. @default 'Sign here' */
  placeholder?: ReactNode;
  /** Clear button. @default true */
  allowClear?: boolean;
  /** A "Type" mode next to "Draw": the typed name is drawn in a handwriting font into the same PNG, for people who cannot draw (keyboard, screen reader, unsteady hands). @default true */
  allowType?: boolean;
  /** Screen reader description of a signed pad (e.g. "Signature of Budi Santoso"). @default '<label>: signed' */
  alt?: string;
  /** Cannot be drawn on, but stays readable. @default false */
  readOnly?: boolean;
  /** Button texts and screen reader label */
  locale?: ComponentLocaleProp<'Signature'>;
}

interface Point {
  x: number;
  y: number;
}

/** What Clear took away, so "Undo clear" can bring it back. */
interface Cleared {
  value: string | null;
  strokes: Point[][];
  typed: string;
  before: string | null;
  drawn: boolean;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { RotateCcw, X };

const DEFAULT_LOCALE = {
  clear: 'Clear',
  undo: 'Undo',
  label: 'Signature pad',
  placeholder: 'Sign here',
  undoClear: 'Undo clear',
  mode: 'Signing method',
  draw: 'Draw',
  type: 'Type',
  typeLabel: 'Type your name',
  empty: 'empty',
  signed: 'signed',
  added: 'Signature added',
  cleared: 'Signature cleared',
  restored: 'Signature restored',
};

/** Handwriting-like fonts found on most systems; the generic cursive family last. */
const SCRIPT_FONT = '"Segoe Script", "Brush Script MT", "Lucida Handwriting", "Apple Chancery", cursive';
/** Space kept free on both sides of the typed name, px. */
const TYPE_INSET = 24;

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

/** Font size of a typed name for a pad of this height. */
const typeSize = (height: number) => Math.max(14, Math.min(36, Math.round(height * 0.24)));

/**
 * Signature pad: sign with a mouse, finger or pen, or type the name (drawn in a handwriting font).
 * The value is a PNG data URL (or null when empty), so it works inside Form.Item and can be sent to
 * the server as is. The pad always looks like white paper with dark ink, also in dark mode, so the
 * saved image reads well when printed.
 *
 * @param {string|null} value / defaultValue   PNG data URL; an existing signature is shown as an image
 * @param {(dataUrl: string|null) => void} onChange   after every stroke or typed change, and null after clearing
 * @param {number} height              px, default 160 (the width follows the container)
 * @param {string} penColor            default '#1f2937' (keep at least 4.5:1 against white)
 * @param {number} strokeWidth         default 2.5
 * @param {React.ReactNode} placeholder   text on the empty pad, default 'Sign here'
 * @param {boolean} allowClear         clear button (with "Undo clear" after it), default true
 * @param {boolean} allowType          "Draw / Type" switch: typing the name is the way for people who cannot draw, default true
 * @param {string} alt                 screen reader description of a signed pad
 * @param {boolean} disabled / readOnly
 * @param {object} locale              { clear, undo, label, undoClear, draw, type, typeLabel, ... }
 * @param {object} classNames / styles   class / style per part: root, canvas, line (the dashed signing
 *                                     line), placeholder, toolbar, undo, clear, undo-clear, switch, input
 * Other props (aria-*, data-*, ...) reach the root (role="group", named by the Form.Item label).
 * Defaults for every Signature can come from <ConfigProvider components={{ Signature: {...} }}>.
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
    allowType = true,
    alt,
    disabled: _disabled,
    readOnly = false,
    status: statusProp,
    id: idProp,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    ...rest
  } = useComponentProps('Signature', props);
  const { RotateCcw, X } = useIcons(ICONS);
  const preset = useFieldPreset('Signature');
  const { disabled, status, id, labelId } = useFieldProps({ disabled: props.disabled, status: statusProp, id: idProp, preset });
  const slot = slots('signature', { className, style, classNames, styles });
  const [value, setValue] = useControlled<string | null>(valueProp, defaultValue);
  const text = useComponentLocale('Signature', DEFAULT_LOCALE, localeProp);
  const placeholder = placeholderProp ?? text.placeholder;
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const strokes = useRef<Point[][]>([]); // strokes drawn in this session, in CSS pixels
  const drawing = useRef<Point[] | null>(null);
  const lastEmitted = useRef<string | null | undefined>(undefined);
  const before = useRef<string | null>(null); // the value before the first stroke of this session (undo goes back to it)
  const refocus = useRef<'input' | 'toolbar' | null>(null); // where focus goes after the focused button went away
  const [drawn, setDrawn] = useState(false); // strokes of this session exist (undo has something to take back)
  const [width, setWidth] = useState(0);
  const [hasInk, setHasInk] = useState(!!value);
  const [modeState, setMode] = useState<'draw' | 'type'>('draw');
  const [typed, setTyped] = useState(''); // the name typed in this session
  const [cleared, setCleared] = useState<Cleared | null>(null); // what Clear took away, until signing starts again
  const [announce, setAnnounce] = useState('');
  const drawId = useRef(0); // counts redraws: an image that finishes loading after a newer redraw is left out
  const locked = disabled || readOnly;
  const canType = allowType && !locked;
  const mode = canType ? modeState : 'draw';

  // the canvas follows the container's width; strokes are kept as points so a resize redraws them
  useLayoutEffect(() => {
    const el = canvasRef.current?.parentElement;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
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
    if (mode === 'type' && typed) {
      // the input shows the typed name itself; the PNG is made off screen (renderTyped)
    } else if (strokes.current.length) {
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
      setTyped('');
      setCleared(null);
    }
    redraw();
  }, [width, height, value, penColor, strokeWidth, mode, typed]); // eslint-disable-line react-hooks/exhaustive-deps -- redraw reads the latest props

  // focus moves on when the focused button went away (Clear, Undo clear, the last Undo), or to the input after "Type"
  useEffect(() => {
    const where = refocus.current;
    if (!where) return;
    refocus.current = null;
    if (where === 'input') return inputRef.current?.focus();
    const root = rootRef.current;
    if (!root || root.contains(document.activeElement)) return;
    const next = root.querySelector<HTMLElement>('[data-signature-action]');
    (next ?? root).focus();
  });

  const emit = (next: string | null, message?: string) => {
    const was = !!value;
    lastEmitted.current = next;
    setValue(next);
    onChange?.(next);
    // empty <-> signed is announced; strokes on an existing signature are not
    if (message) setAnnounce(message);
    else if (was !== !!next) setAnnounce(next ? text.added : text.cleared);
  };

  // the canvas is mounted while its pointer events and buttons run
  const canvas = () => canvasRef.current!;
  const pointAt = (e: PointerEvent<HTMLCanvasElement>): Point => {
    const r = canvas().getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    if (locked || mode === 'type' || e.button > 0) return;
    e.preventDefault();
    canvas().setPointerCapture?.(e.pointerId);
    setCleared(null); // signing again: Clear can no longer be undone
    setTyped('');
    // signing over an image from outside (or a typed name) starts a fresh signature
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

  /** The typed name as a PNG the size of the pad, the name centered just above the signing line. */
  const renderTyped = (name: string) => {
    const w = width || canvas().clientWidth || 300;
    const dpr = window.devicePixelRatio || 1;
    const off = document.createElement('canvas');
    off.width = w * dpr;
    off.height = height * dpr;
    const ctx = off.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      let size = typeSize(height);
      ctx.font = `${size}px ${SCRIPT_FONT}`;
      // a long name shrinks to fit the width
      while (size > 12 && ctx.measureText(name).width > w - TYPE_INSET * 2) {
        size -= 2;
        ctx.font = `${size}px ${SCRIPT_FONT}`;
      }
      ctx.fillStyle = penColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(name, w / 2, Math.max(size, height - 42));
    }
    return off.toDataURL('image/png');
  };

  const onType = (e: ChangeEvent<HTMLInputElement>) => {
    if (locked) return;
    const name = e.target.value;
    if (!typed && strokes.current.length === 0) before.current = value ?? null;
    strokes.current = []; // a typed name replaces strokes drawn before
    setDrawn(false);
    setCleared(null);
    setTyped(name);
    setHasInk(!!name.trim());
    emit(name.trim() ? renderTyped(name.trim()) : null);
  };

  const switchMode = (next: 'draw' | 'type') => {
    if (next === mode) return;
    setMode(next);
    if (next === 'type') refocus.current = 'input';
  };

  const clear = () => {
    setCleared({ value: value ?? null, strokes: strokes.current, typed, before: before.current, drawn });
    strokes.current = [];
    setDrawn(false);
    setHasInk(false);
    setTyped('');
    refocus.current = 'toolbar';
    emit(null, text.cleared);
    redraw();
  };
  const undoClear = () => {
    if (!cleared) return;
    strokes.current = cleared.strokes;
    before.current = cleared.before;
    setDrawn(cleared.drawn);
    setTyped(cleared.typed);
    setHasInk(!!cleared.value);
    setCleared(null);
    refocus.current = 'toolbar';
    emit(cleared.value, text.restored); // the restored value redraws the pad (effect above)
  };
  const undo = () => {
    if (!strokes.current.length) return;
    strokes.current = strokes.current.slice(0, -1);
    if (!strokes.current.length) {
      // back to what was there before signing: empty, or the signature from outside
      setDrawn(false);
      setHasInk(!!before.current);
      refocus.current = 'toolbar';
      emit(before.current); // the new value redraws the pad (effect above)
      return;
    }
    redraw();
    emit(canvas().toDataURL('image/png'));
  };

  const empty = !hasInk;
  const showSwitch = canType && (empty || mode === 'type');
  const showToolbar = !locked && (!empty || !!cleared);
  const label = ariaLabel ?? (ariaLabelledby || labelId ? undefined : text.label);
  const pressed = (on: boolean) => (on ? 'bg-gray-900 font-medium text-white' : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900');
  const action =
    'pointer-events-auto flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-white/90 px-3 text-sm text-gray-700 shadow-xs ring-1 ring-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary [&_svg]:size-3.5';
  return (
    <div
      ref={rootRef}
      id={id}
      role="group"
      aria-label={label}
      aria-labelledby={ariaLabelledby ?? (ariaLabel ? undefined : labelId)}
      tabIndex={-1}
      {...rest}
      {...slot(
        'root',
        cx(
          'group/field relative w-full overflow-hidden rounded-md border bg-white transition-colors outline-none',
          status === 'error' ? 'border-danger' : status === 'warning' ? 'border-warning' : 'border-line dark:border-line-dark',
          locked ? 'cursor-not-allowed' : mode === 'type' ? 'cursor-text' : 'cursor-crosshair',
          disabled && 'opacity-60'
        ),
        { height }
      )}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={empty ? `${text.label}: ${text.empty}` : (alt ?? `${text.label}: ${text.signed}`)}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        {...slot('canvas', 'block touch-none select-none', { width: '100%', height })}
      />
      {/* signing line and placeholder, like on paper */}
      <span aria-hidden="true" {...slot('line', 'pointer-events-none absolute inset-x-6 bottom-9 border-b border-dashed border-gray-300')} />
      {empty && mode === 'draw' && (
        <span aria-hidden="true" {...slot('placeholder', 'pointer-events-none absolute inset-x-0 bottom-3 text-center text-sm text-gray-600')}>
          {placeholder}
        </span>
      )}
      {mode === 'type' && (
        <input
          ref={inputRef}
          type="text"
          value={typed}
          onChange={onType}
          aria-label={text.typeLabel}
          aria-invalid={status === 'error' || undefined}
          placeholder={empty ? text.typeLabel : undefined}
          autoComplete="name"
          maxLength={80}
          {...slot(
            'input',
            'absolute inset-x-6 bottom-10 rounded-md border-0 bg-transparent px-2 text-center outline-none placeholder:font-sans placeholder:text-sm placeholder:text-gray-600 focus-visible:ring-2 focus-visible:ring-primary',
            { fontFamily: SCRIPT_FONT, fontSize: typeSize(height), color: penColor, caretColor: penColor }
          )}
        />
      )}
      {showSwitch && (
        <span role="group" aria-label={text.mode} {...slot('switch', 'absolute top-2 left-2 flex gap-1 rounded-lg bg-white/90 p-0.5 shadow-xs ring-1 ring-black/10')}>
          {(['draw', 'type'] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => switchMode(m)}
              className={cx(
                'flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-md px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                pressed(mode === m)
              )}
            >
              {m === 'draw' ? text.draw : text.type}
            </button>
          ))}
        </span>
      )}
      {showToolbar && (
        <span {...slot('toolbar', 'pointer-events-none absolute top-2 right-2 flex gap-4')}>
          {cleared && empty ? (
            <button type="button" data-signature-action="" onClick={undoClear} {...slot('undo-clear', cx(action, 'hover:text-gray-900'))}>
              <RotateCcw aria-hidden="true" />
              {text.undoClear}
            </button>
          ) : (
            <>
              {/* undo takes back strokes of this session only; a signature from outside has none */}
              {drawn && mode === 'draw' && (
                <button type="button" data-signature-action="" onClick={undo} {...slot('undo', cx(action, 'hover:text-gray-900'))}>
                  <RotateCcw aria-hidden="true" />
                  {text.undo}
                </button>
              )}
              {allowClear && (
                <button type="button" data-signature-action="" onClick={clear} {...slot('clear', cx(action, 'hover:text-danger'))}>
                  <X aria-hidden="true" />
                  {text.clear}
                </button>
              )}
            </>
          )}
        </span>
      )}
      <span role="status" className="sr-only">
        {announce}
      </span>
    </div>
  );
}
