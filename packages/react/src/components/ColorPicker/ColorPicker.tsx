import { useContext, useEffect, useId, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { FIELD_SIZES, FormItemContext, fieldBox, useControlled, useFieldPreset, useFieldProps } from '../Form/context.ts';
import Input from '../Input/Input.tsx';
import InputNumber from '../InputNumber/InputNumber.tsx';
import { FloatingTrigger } from '../Popover/Popover.tsx';
import Radio from '../Radio/Radio.tsx';
import {
  colorNameKey,
  formatColor,
  hsvToRgb,
  isHexText,
  isLightColor,
  parseColor,
  rgbToHsv,
  sameColor,
  toCss,
  withChannel,
} from '@klaveriuzent/essential-ui-core/ColorPicker/colorUtils.js';
import type { FormItemContextValue } from '../Form/context.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ComponentSize } from '../Form/context.ts';
import type { FieldBaseProps } from '../Input/Input.tsx';
import type { Placement } from '../Popover/Popover.tsx';
import type { ColorFormat, Hsva, Rgb } from '@klaveriuzent/essential-ui-core/ColorPicker/colorUtils.js';
import type { ButtonHTMLAttributes, CSSProperties, HTMLAttributes, KeyboardEvent, PointerEvent, ReactNode } from 'react';

/** Parts of a ColorPicker (classNames / styles keys; data-slot="color-picker-<part>"; popup takes only class / style). */
export type ColorPickerPart =
  | 'root'
  | 'swatch'
  | 'text'
  | 'popup'
  | 'panel'
  | 'area'
  | 'track'
  | 'preview'
  | 'format'
  | 'inputs'
  | 'presets'
  | 'preset-title'
  | 'preset'
  | 'clear';

/** Text format of a ColorPicker value. */
export type ColorPickerFormat = ColorFormat;

/** A color as the picker holds it: hue 0..360, saturation and brightness 0..100, alpha 0..1. */
export type ColorPickerColor = Hsva;

/** A preset color with its own name, e.g. { color: '#0d6efd', label: 'Primary blue' }. */
export interface ColorPickerPresetColor {
  /** The color in any readable format */
  color: string;
  /** Name read by screen readers and shown as the tooltip (default: a plain color name) */
  label?: string;
}

/** A group of ready colors in the panel. */
export interface ColorPickerPreset {
  /** Title of the group */
  label: ReactNode;
  /** Colors in any readable format, or { color, label } */
  colors: (string | ColorPickerPresetColor)[];
}

export interface ColorPickerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'defaultValue' | 'onChange' | 'className' | 'style' | 'children' | 'disabled' | 'type'>,
    Omit<FieldBaseProps, 'variant'>,
    PartProps<ColorPickerPart> {
  /** Any readable color: '#0d6efd', 'rgb(...)', 'hsb(...)'; null = no color */
  value?: string | null;
  /** Color at the start (uncontrolled). @default null */
  defaultValue?: string | null;
  /** The color in the chosen format, and its hex */
  onChange?: (color: string | null, hex: string | null) => void;
  /** Once a drag / edit ends */
  onChangeComplete?: (color: string | null, hex: string | null) => void;
  /** Text format of onChange and the panel inputs (controlled) */
  format?: ColorPickerFormat;
  /** Text format at the start (uncontrolled). @default 'hex' */
  defaultFormat?: ColorPickerFormat;
  /** Format switched in the panel */
  onFormatChange?: (format: ColorPickerFormat) => void;
  /** Groups of ready colors */
  presets?: ColorPickerPreset[];
  /** A Clear button; the value becomes null. @default false */
  allowClear?: boolean;
  /** No opacity. @default false */
  disabledAlpha?: boolean;
  /** Color text next to the swatch. @default false */
  showText?: boolean | ((color: ColorPickerColor | null) => ReactNode);
  /** Panel open (controlled) */
  open?: boolean;
  /** Called when the panel opens or closes */
  onOpenChange?: (open: boolean) => void;
  /** Panel position. @default 'bottomLeft' */
  placement?: Placement;
  /** Your own trigger instead of the swatch */
  children?: ReactNode;
  /** Texts: picker, area, hue, alpha, clear, empty, hex, rgb, hsb, ... */
  locale?: ComponentLocaleProp<'ColorPicker'>;
  /** Wraps the panel, e.g. to add a note or your own button below it */
  panelRender?: (panel: ReactNode) => ReactNode;
  /** Same as classNames.popup */
  popupClassName?: string;
  /** Same as styles.popup */
  popupStyle?: CSSProperties;
}

type PickerSlot = Slot<ColorPickerPart>;
type PickerLocale = ComponentLocale<'ColorPicker'>;

const DEFAULT_LOCALE = {
  picker: 'Choose color',
  area: 'Saturation and brightness',
  saturation: 'Saturation',
  brightness: 'Brightness',
  hue: 'Hue',
  alpha: 'Opacity',
  clear: 'Clear',
  undo: 'Restore',
  empty: 'No color',
  hex: 'HEX',
  rgb: 'RGB',
  hsb: 'HSB',
  format: 'Format',
  red: 'Red',
  green: 'Green',
  blue: 'Blue',
  hexError: 'A hex code has 3, 4, 6 or 8 digits 0-9 / A-F, e.g. 1677FF',
  names: {
    red: 'red',
    orange: 'orange',
    brown: 'brown',
    yellow: 'yellow',
    green: 'green',
    cyan: 'cyan',
    blue: 'blue',
    purple: 'purple',
    pink: 'pink',
    white: 'white',
    gray: 'gray',
    black: 'black',
  },
};

// fields inside the panel must not take the Form.Item's id, label, status or help (the trigger has them)
const NO_ITEM: FormItemContextValue = {};

/** Plain color name from the locale, e.g. 'blue'. */
const nameOf = (c: Hsva, locale: PickerLocale): string => {
  const key = colorNameKey(c);
  return locale.names?.[key] ?? key;
};

/** What a screen reader hears for a color: '#0D6EFD, blue' (+ ', Opacity 50%'), or the "no color" text. */
const describeColor = (c: Hsva | null, locale: PickerLocale): string => {
  if (!c) return locale.empty;
  const text = `${formatColor({ ...c, a: 1 }, 'hex').toUpperCase()}, ${nameOf(c, locale)}`;
  return c.a < 1 ? `${text}, ${locale.alpha} ${Math.round(c.a * 100)}%` : text;
};

// light / dark squares behind transparent colors
const CHECKER = { backgroundImage: 'conic-gradient(#d4d4d4 25%, #fff 0 50%, #d4d4d4 0 75%, #fff 0)', backgroundSize: '8px 8px' };
// a red slash over white: "no color"
const EMPTY = { background: 'linear-gradient(to top right, transparent calc(50% - 1px), #dc3545 calc(50% - 1px), #dc3545 calc(50% + 1px), transparent calc(50% + 1px)), #fff' };
const HUES = 'linear-gradient(to right, #f00 0%, #ff0 16.66%, #0f0 33.33%, #0ff 50%, #00f 66.66%, #f0f 83.33%, #f00 100%)';
const SWATCH: Record<ComponentSize, string> = { small: 'size-4', middle: 'size-5', large: 'size-6' };

/** Square showing a color over the checkerboard (or the "no color" slash). */
interface SwatchProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'color'> {
  color: Hsva | null;
}

function Swatch({ color, className, style, ...rest }: SwatchProps) {
  return (
    <span {...rest} className={cx('relative inline-block shrink-0 overflow-hidden rounded ring-1 ring-black/45 ring-inset dark:ring-white/45', className)} style={{ ...(color ? CHECKER : EMPTY), ...style }}>
      {color && <span className="absolute inset-0" style={{ background: toCss(color) }} />}
    </span>
  );
}

/** Dragging inside an element: calls onMove with the pointer position as 0..1 ratios, onEnd once released. */
function useDrag(onMove: (x: number, y: number) => void, onEnd: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const at = (e: PointerEvent<HTMLDivElement>): [number, number] => {
    // the element is mounted while its pointer events run
    const r = ref.current!.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };
  const dragging = useRef(false);
  return {
    ref,
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      dragging.current = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      e.currentTarget.querySelector<HTMLElement>('[role=slider]')?.focus({ preventScroll: true });
      onMove(...at(e));
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => dragging.current && onMove(...at(e)),
    onPointerUp: () => {
      if (!dragging.current) return;
      dragging.current = false;
      onEnd();
    },
    onPointerCancel: () => {
      dragging.current = false;
    },
  };
}

/** A horizontal track (hue or opacity) with a round thumb. */
interface TrackProps {
  value: number;
  max: number;
  onChange: (value: number) => void;
  onEnd: () => void;
  background: string;
  label: string;
  valueText: string;
  checker?: boolean;
  slot: PickerSlot;
}

function Track({ value, max, onChange, onEnd, background, label, valueText, checker, slot }: TrackProps) {
  const drag = useDrag((x) => onChange(x * max), onEnd);
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    const big = e.shiftKey ? 10 : 1;
    const unit = max / 100;
    const moves: Partial<Record<string, number>> = { ArrowRight: unit * big, ArrowUp: unit * big, ArrowLeft: -unit * big, ArrowDown: -unit * big, PageUp: unit * 10, PageDown: -unit * 10 };
    const move = moves[e.key];
    let next;
    if (move !== undefined) next = value + move;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = max;
    else return;
    e.preventDefault();
    onChange(Math.min(max, Math.max(0, next)));
    onEnd();
  };
  // the bar is 12 px, its pointer area 24 px high (target size)
  return (
    <div {...drag} {...slot('track', 'relative h-6 cursor-pointer touch-none')}>
      <div className="absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 rounded-full" style={checker ? CHECKER : undefined}>
        <div className="absolute inset-0 rounded-full ring-1 ring-black/10 ring-inset dark:ring-white/10" style={{ background }} />
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={Math.round(max)}
        aria-valuenow={Math.round(value)}
        aria-valuetext={valueText}
        onKeyDown={keys}
        className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.25),0_1px_3px_rgba(0,0,0,0.3)] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
        style={{ left: `${(value / max) * 100}%` }}
      />
    </div>
  );
}

/** The panel: saturation / brightness area, hue and opacity tracks, inputs, presets. */
interface PanelProps {
  color: Hsva | null;
  setColor: (c: Hsva | null) => void;
  done: (c?: Hsva | null) => void;
  format: ColorFormat;
  setFormat: (f: ColorFormat) => void;
  disabledAlpha: boolean;
  presets: ColorPickerPreset[] | undefined;
  allowClear: boolean;
  onClear: () => void;
  /** Closes the panel (focus goes back to the trigger) */
  close: () => void;
  locale: PickerLocale;
  slot: PickerSlot;
}

const isFormat = (v: unknown): v is ColorFormat => v === 'hex' || v === 'rgb' || v === 'hsb';
const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])';
const hexOf = (c: Hsva | null): string => (c ? formatColor(c, 'hex').slice(1) : '');

function Panel({ color, setColor, done, format, setFormat, disabledAlpha, presets, allowClear, onClear, close, locale, slot }: PanelProps) {
  const c: Hsva = color ?? { h: 0, s: 0, v: 100, a: 1 };
  const rgb = hsvToRgb(c);
  const area = useDrag((x, y) => setColor({ ...c, s: x * 100, v: (1 - y) * 100 }), done);
  const rootRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const errorId = `${useId()}-hex-error`;
  const [hexText, setHexText] = useState('');
  const [hexError, setHexError] = useState(false);
  const hexFocused = useRef(false);
  // the color when the hex field got focus: Esc goes back to it
  const hexStart = useRef<Hsva | null>(null);
  // the color before Clear: "Restore" brings it back while the panel is open
  const [cleared, setCleared] = useState<Hsva | null>(null);

  useEffect(() => {
    // while typing in the field its text stays as typed ("abc" must not turn into "aabbcc" before "def"
    // follows); it is rewritten on blur
    if (!hexFocused.current) {
      setHexText(hexOf(color));
      setHexError(false);
    }
  }, [color]);

  // Opening moves focus to the area's thumb, so the panel is reachable by keyboard (it sits at the end
  // of <body>). Runs after the popup's own focus step, so it wins.
  useEffect(() => {
    const frame = requestAnimationFrame(() => thumbRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, []);

  // Tab out of the last control / Shift+Tab out of the first one: close and go on from the trigger,
  // instead of landing at the end of the page.
  const onPanelKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || e.defaultPrevented) return;
    const box = rootRef.current?.closest('[data-popup]') ?? rootRef.current;
    const items = [...(box?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].filter((el) => !(el instanceof HTMLInputElement && el.type === 'radio' && !el.checked));
    if (!items.length) return;
    if (e.shiftKey && e.target === items[0]) {
      e.preventDefault();
      close();
    } else if (!e.shiftKey && e.target === items[items.length - 1]) {
      // no preventDefault: focus is back on the trigger before the browser moves on to what follows it
      close();
    }
  };

  const areaKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    const big = e.shiftKey ? 10 : 1;
    const moves: Partial<Record<string, ['s' | 'v', number]>> = {
      ArrowRight: ['s', big],
      ArrowLeft: ['s', -big],
      ArrowUp: ['v', big],
      ArrowDown: ['v', -big],
      PageUp: ['v', 10],
      PageDown: ['v', -10],
      Home: ['s', -100],
      End: ['s', 100],
    };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    const [key, d] = move;
    setColor(withChannel(c, key, c[key] + d));
    done();
  };

  const num = (val: number, max: number, onValue: (v: number) => void, label: string) => (
    <InputNumber size="small" controls={false} min={0} max={max} precision={0} value={Math.round(val)} onChange={(v) => v !== null && (onValue(v), done())} aria-label={label} className="min-w-0 flex-1" />
  );
  const setRgb = (key: keyof Rgb, v: number) => {
    const hsv = rgbToHsv({ ...rgb, [key]: v });
    // a grey has no hue: keep the current one so the hue track does not jump to red
    setColor({ ...hsv, h: hsv.s === 0 ? c.h : hsv.h, a: c.a });
  };
  const hueName = nameOf({ h: c.h, s: 100, v: 100, a: 1 }, locale);
  const showRestore = allowClear && color === null && cleared !== null;

  return (
    <FormItemContext.Provider value={NO_ITEM}>
      <div ref={rootRef} onKeyDown={onPanelKey} {...slot('panel', 'flex w-64 flex-col gap-3 p-3')}>
        <div
          {...area}
          {...slot('area', 'relative h-36 cursor-crosshair touch-none overflow-hidden rounded-md', {
            background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(${c.h} 100% 50%)`,
          })}
        >
          <div
            ref={thumbRef}
            role="slider"
            tabIndex={0}
            aria-label={locale.area}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(c.s)}
            aria-valuetext={`${locale.saturation} ${Math.round(c.s)}%, ${locale.brightness} ${Math.round(c.v)}%`}
            onKeyDown={areaKeys}
            className="absolute size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.3),0_1px_3px_rgba(0,0,0,0.3)] outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
            style={{ left: `${c.s}%`, top: `${100 - c.v}%`, background: formatColor({ ...c, a: 1 }) }}
          />
        </div>

        <div className="flex items-center gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Track
              value={c.h}
              max={360}
              onChange={(h) => setColor({ ...c, h: Math.min(359.999, h) })}
              onEnd={done}
              background={HUES}
              label={locale.hue}
              valueText={`${Math.round(c.h)}°, ${hueName}`}
              slot={slot}
            />
            {!disabledAlpha && (
              <Track
                value={c.a * 100}
                max={100}
                onChange={(a) => setColor({ ...c, a: Math.round(a) / 100 })}
                onEnd={done}
                checker
                background={`linear-gradient(to right, transparent, ${formatColor({ ...c, a: 1 })})`}
                label={locale.alpha}
                valueText={`${Math.round(c.a * 100)}%`}
                slot={slot}
              />
            )}
          </div>
          <Swatch color={color} {...slot('preview', 'size-8 rounded-md')} />
        </div>

        <div {...slot('format', 'flex items-center gap-1.5')}>
          <Radio.Group
            optionType="button"
            size="small"
            value={format}
            aria-label={locale.format}
            onChange={(e) => {
              if (isFormat(e.target.value)) setFormat(e.target.value);
            }}
            options={[
              { label: locale.hex, value: 'hex' },
              { label: locale.rgb, value: 'rgb' },
              { label: locale.hsb, value: 'hsb' },
            ]}
          />
        </div>
        <div {...slot('inputs', 'flex items-center gap-1.5')}>
          {format === 'hex' && (
            <Input
              size="small"
              prefix="#"
              value={hexText}
              placeholder="1677FF"
              maxLength={9}
              status={hexError ? 'error' : undefined}
              aria-invalid={hexError || undefined}
              aria-describedby={hexError ? errorId : undefined}
              aria-label={locale.hex}
              className="min-w-0 flex-1"
              onChange={(e) => {
                const t = e.target.value.trim().replace(/^#/, '');
                setHexText(t);
                if (isHexText(t)) {
                  setHexError(false);
                  const parsed = parseColor(`#${t}`);
                  if (parsed) setColor(disabledAlpha ? { ...parsed, a: 1 } : parsed);
                } else {
                  // a wrong letter shows the hint at once; a code still being typed waits for blur
                  setHexError(/[^\da-f]/i.test(t) || t.length > 8);
                }
              }}
              onKeyDown={(e) => {
                // Esc takes back what was typed (and the color it made); a second Esc closes the panel
                const start = hexStart.current;
                if (e.key !== 'Escape' || e.nativeEvent.isComposing || (hexText === hexOf(start) && !hexError)) return;
                e.preventDefault();
                e.stopPropagation();
                if (!sameColor(start, color)) setColor(start);
                setHexText(hexOf(start));
                setHexError(false);
              }}
              onFocus={() => {
                hexFocused.current = true;
                hexStart.current = color;
              }}
              onBlur={() => {
                hexFocused.current = false;
                // a wrong code stays, with the hint, so it can be fixed instead of silently dropped
                if (hexText === '' || isHexText(hexText)) {
                  setHexText(hexOf(color));
                  setHexError(false);
                } else setHexError(true);
                done();
              }}
            />
          )}
          {format === 'rgb' && (
            <>
              {num(rgb.r, 255, (v) => setRgb('r', v), locale.red)}
              {num(rgb.g, 255, (v) => setRgb('g', v), locale.green)}
              {num(rgb.b, 255, (v) => setRgb('b', v), locale.blue)}
            </>
          )}
          {format === 'hsb' && (
            <>
              {num(c.h, 359, (v) => setColor(withChannel(c, 'h', v)), locale.hue)}
              {num(c.s, 100, (v) => setColor(withChannel(c, 's', v)), locale.saturation)}
              {num(c.v, 100, (v) => setColor(withChannel(c, 'v', v)), locale.brightness)}
            </>
          )}
          {!disabledAlpha && (
            <div className="w-[5.5rem] shrink-0">
              <InputNumber
                size="small"
                controls={false}
                min={0}
                max={100}
                precision={0}
                value={Math.round(c.a * 100)}
                onChange={(v) => v !== null && (setColor({ ...c, a: v / 100 }), done())}
                addonAfter="%"
                aria-label={locale.alpha}
              />
            </div>
          )}
        </div>
        {format === 'hex' && hexError && (
          <p id={errorId} className="-mt-1.5 text-xs text-danger">
            {locale.hexError}
          </p>
        )}

        {presets?.map((group, gi) => (
          <div key={typeof group.label === 'string' ? group.label : gi} {...slot('presets', 'flex flex-col gap-1.5 border-t border-line pt-2.5 dark:border-line-dark')}>
            <span {...slot('preset-title', 'text-xs font-medium text-ink/65 dark:text-ink-dark/65')}>{group.label}</span>
            <div className="flex flex-wrap gap-1">
              {(group.colors ?? []).map((item, ci) => {
                const col = typeof item === 'string' ? item : item?.color;
                const own = typeof item === 'string' ? undefined : item?.label;
                const parsed = parseColor(col);
                const active = sameColor(parsed, color);
                const hex = parsed ? formatColor({ ...parsed, a: 1 }, 'hex').toUpperCase() : '';
                const name = own ?? (parsed ? nameOf(parsed, locale) : locale.empty);
                return (
                  <button
                    key={`${col}-${ci}`}
                    type="button"
                    title={own ? `${own} (${col})` : col}
                    aria-label={hex ? `${name} ${hex}` : name}
                    aria-pressed={active}
                    onClick={() => {
                      setColor(parsed);
                      done(parsed);
                      close();
                    }}
                    {...slot(
                      'preset',
                      cx(
                        'relative cursor-pointer rounded-md p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-primary',
                        active ? 'ring-2 ring-primary' : 'hover:ring-2 hover:ring-black/15 dark:hover:ring-white/25'
                      )
                    )}
                  >
                    <Swatch color={parsed} className="block size-5" />
                    {active && (
                      // a check, so the chosen one is not told by the ring color alone
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        className="pointer-events-none absolute inset-0 m-auto size-3.5"
                        fill="none"
                        stroke={isLightColor(parsed) ? '#212529' : '#fff'}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3.5 8.5l3 3 6-7" />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {allowClear && (
          <div className="flex justify-end border-t border-line pt-2 dark:border-line-dark">
            <button
              type="button"
              onClick={() => {
                if (showRestore) {
                  setColor(cleared);
                  done(cleared);
                  setCleared(null);
                } else {
                  setCleared(color);
                  onClear();
                }
              }}
              {...slot(
                'clear',
                'min-h-6 cursor-pointer rounded px-2 py-1 text-xs text-ink/65 hover:bg-black/[0.05] hover:text-danger dark:text-ink-dark/65 dark:hover:bg-white/10'
              )}
            >
              {showRestore ? locale.undo : locale.clear}
            </button>
          </div>
        )}
      </div>
    </FormItemContext.Provider>
  );
}

/**
 * Color field: a swatch that opens a panel with a saturation / brightness area, hue and opacity
 * tracks, HEX / RGB / HSB inputs and preset colors. E.g. a label color for statuses, or a company's
 * theme color.
 *
 * @param {string|null} value / defaultValue   any readable color ('#0d6efd', 'rgb(...)', 'hsb(...)')
 * @param {(color: string|null, hex: string|null) => void} onChange   color in `format`, plus its hex
 * @param {(color: string|null, hex: string|null) => void} onChangeComplete   once a drag / edit ends
 * @param {'hex'|'rgb'|'hsb'} format / defaultFormat   text format of onChange and the inputs
 * @param {(format) => void} onFormatChange
 * @param {{ label, colors: (string | { color, label? })[] }[]} presets   a preset closes the panel when picked
 * @param {boolean} allowClear     a Clear button; the value becomes null
 * @param {boolean} disabledAlpha  no opacity
 * @param {boolean|((color) => ReactNode)} showText   text next to the swatch
 * @param {boolean} open / onOpenChange
 * @param {'small'|'middle'|'large'} size
 * @param {(panel: ReactNode) => ReactNode} panelRender   wrap the panel, e.g. to add your own colors or a note
 * @param {string} popupClassName / {object} popupStyle   same as classNames.popup / styles.popup
 * @param {object} classNames / styles   class / style per part: root (the swatch button), swatch, text, popup,
 *                                       panel, area, track, preview, format, inputs, presets, preset-title, preset,
 *                                       clear (parts carry data-slot="color-picker-<part>"; the popup takes only
 *                                       the class / style)
 * Other props (data-*, ...) reach the swatch button. Defaults for every ColorPicker can come from
 * <ConfigProvider components={{ ColorPicker: {...} }}>.
 */
export default function ColorPicker(props: ColorPickerProps) {
  const {
    value: valueProp,
    defaultValue = null,
    onChange,
    onChangeComplete,
    format: formatProp,
    defaultFormat = 'hex',
    onFormatChange,
    presets,
    allowClear = false,
    disabledAlpha = false,
    showText = false,
    panelRender,
    open,
    onOpenChange,
    placement = 'bottomLeft',
    popupClassName,
    popupStyle,
    size: _size, // resolved below, so a preset size sits under the Form size
    disabled: _disabled,
    status: statusProp,
    id: idProp,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    children,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledby,
    'aria-describedby': ariaDescribedby,
    ...rest // data-* and other attributes reach the swatch button
  } = useComponentProps('ColorPicker', props);
  const slot = slots('color-picker', {
    className,
    style,
    classNames: popupClassName ? { ...classNames, popup: cx(popupClassName, classNames?.popup) } : classNames,
    styles: popupStyle ? { ...styles, popup: { ...popupStyle, ...styles?.popup } } : styles,
  });
  const locale = useComponentLocale('ColorPicker', DEFAULT_LOCALE, localeProp);
  const preset = useFieldPreset('ColorPicker');
  const { size, disabled, status, id, labelId } = useFieldProps({ size: props.size, disabled: props.disabled, status: statusProp, id: idProp, preset });
  const [value, setValue] = useControlled<string | null>(valueProp, defaultValue);
  const [format, setFormatState] = useControlled<ColorFormat>(formatProp, defaultFormat);
  // keep the exact HSV while dragging: a grey has no hue, so the hue would jump without this
  const [color, setColorState] = useState<Hsva | null>(() => parseColor(value));
  const latest = useRef<Hsva | null>(color);

  useEffect(() => {
    const parsed = parseColor(value);
    if (!sameColor(parsed, latest.current)) {
      latest.current = parsed;
      setColorState(parsed);
    }
  }, [value]);

  const out = (c: Hsva | null): [string, string] | [null, null] => (c ? [formatColor(c, format), formatColor(c, 'hex')] : [null, null]);

  const setColor = (c: Hsva | null) => {
    const next = c && disabledAlpha ? { ...c, a: 1 } : c;
    latest.current = next;
    setColorState(next);
    const [text, hex] = out(next);
    if (text !== (value ?? null)) {
      setValue(text);
      onChange?.(text, hex);
    }
  };
  const done = (c: Hsva | null = latest.current) => {
    const [text, hex] = out(c);
    onChangeComplete?.(text, hex);
  };
  const setFormat = (f: ColorFormat) => {
    setFormatState(f);
    onFormatChange?.(f);
    if (latest.current) {
      const [text, hex] = [formatColor(latest.current, f), formatColor(latest.current, 'hex')];
      setValue(text);
      onChange?.(text, hex);
    }
  };

  const text = typeof showText === 'function' ? showText(color) : showText ? (color ? formatColor(color, format) : locale.empty) : null;
  const s = FIELD_SIZES[size];

  // open state kept here too, so picking a preset can close the panel
  const [openState, setOpenState] = useControlled<boolean>(open, false);
  const isOpen = openState && !disabled;
  const changeOpen = (next: boolean) => {
    setOpenState(next);
    onOpenChange?.(next);
  };

  // Accessible name: "<label>: #0D6EFD, blue" (+ the shown text when it says more). The Form.Item label,
  // an own aria-labelledby or aria-label name it; the value is always read after it.
  const baseId = useId();
  const panelId = `${baseId}-panel`;
  const prefixId = `${baseId}-name`;
  const valueId = `${baseId}-value`;
  const textId = `${baseId}-text`;
  const item = useContext(FormItemContext);
  const ownPrefix = !ariaLabelledby && (ariaLabel || !labelId);
  const textSaysMore = text !== null && (typeof showText === 'function' || (color !== null && format !== 'hex'));
  const labelledBy = [ariaLabelledby ?? (ownPrefix ? prefixId : labelId), valueId, textSaysMore && textId].filter(Boolean).join(' ');
  const describedBy = [ariaDescribedby, item.describedBy].filter(Boolean).join(' ') || undefined;

  const trigger = children ?? (
    <button
      {...rest}
      type="button"
      id={id}
      disabled={disabled}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      aria-controls={isOpen ? panelId : undefined}
      {...slot(
        'root',
        cx(
          fieldBox({ status, disabled, rounded: 'rounded-md' }),
          s.h,
          s.text,
          'inline-flex cursor-pointer items-center gap-2 px-1 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:outline-none disabled:cursor-not-allowed',
          text !== null && 'pr-2.5'
        )
      )}
    >
      {ownPrefix && (
        <span id={prefixId} className="sr-only">
          {`${ariaLabel || locale.picker}:`}
        </span>
      )}
      <span id={valueId} className="sr-only">
        {describeColor(color, locale)}
      </span>
      <Swatch color={color} {...slot('swatch', SWATCH[size] ?? SWATCH.middle)} />
      {text !== null && (
        <span id={textId} {...slot('text', 'font-mono text-[0.92em] whitespace-nowrap')}>
          {text}
        </span>
      )}
    </button>
  );

  const panel = (
    <Panel
      color={color}
      setColor={setColor}
      done={done}
      format={format}
      setFormat={setFormat}
      disabledAlpha={disabledAlpha}
      presets={presets}
      allowClear={allowClear}
      onClear={() => {
        setColor(null);
        done(null);
      }}
      close={() => changeOpen(false)}
      locale={locale}
      slot={slot}
    />
  );

  return (
    <FloatingTrigger
      trigger="click"
      placement={placement}
      arrow={false}
      open={openState}
      onOpenChange={changeOpen}
      disabled={disabled}
      role="dialog"
      zIndex={1050}
      // focus goes back to the trigger when the panel closes (Esc, outside click, a preset)
      autoFocusPanel
      panelAttrs={{ id: panelId, 'aria-label': locale.picker }}
      // at 200 % zoom / on a low screen the panel scrolls instead of being cut off
      panelClassName={slot.cls(
        'popup',
        'max-h-[calc(100dvh-16px)] overflow-y-auto rounded-lg border border-line bg-surface text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark'
      )}
      panelStyle={slot.sty('popup')}
      popup={panelRender ? panelRender(panel) : panel}
    >
      {trigger}
    </FloatingTrigger>
  );
}
