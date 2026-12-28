import { useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { compareClip, compareIsTap, compareKey, compareName, comparePercent, compareTapIgnored, compareValueText, pointerPercent } from '@klaveriuzent/essential-ui-core/Compare/compare.js';
import type { CompareLayout } from '@klaveriuzent/essential-ui-core/Compare/compare.js';
import { COMPARE_AFTER, COMPARE_BEFORE, COMPARE_ROOT, compareDividerClass, compareHandleClass, compareLabelClass, compareLabelHidden, compareMotion } from '@klaveriuzent/essential-ui-core/recipes/compare.js';
import type { ComparePart } from '@klaveriuzent/essential-ui-core/recipes/compare.js';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, KeyboardEvent, PointerEvent, ReactNode } from 'react';

export type { CompareLayout, ComparePart };

export interface CompareProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'onChange' | 'defaultValue'>, PartProps<ComparePart> {
  /** The earlier state: an image, map, video or any content. Shown before the divider. */
  before?: ReactNode;
  /** The later state, the same size as before. Shown after the divider; it also sets the height. */
  after?: ReactNode;
  /** Divider position in percent, 0 to 100 (controlled). */
  value?: number;
  /** Divider position at first. @default 50 */
  defaultValue?: number;
  /** The divider moved. */
  onChange?: (value: number) => void;
  /** horizontal: before on the left, after on the right; vertical: before on top. @default 'horizontal' */
  layout?: CompareLayout;
  /** drag: move the divider by its handle, or tap / click the area to move it there (links, buttons and fields inside stay usable); hover: the divider follows the pointer. @default 'drag' */
  trigger?: 'drag' | 'hover';
  /** Step of the arrow keys (percent). @default 1 */
  step?: number;
  /** Show a round handle with arrows on the divider. Off: only the line, which you drag itself, so nothing covers the content. @default false */
  handle?: boolean;
  /** Label in the corner of the before side, e.g. "2024". */
  beforeLabel?: ReactNode;
  /** Label in the corner of the after side, e.g. "2026". */
  afterLabel?: ReactNode;
  /** Height of the area (number = px). @default the height of the after content */
  height?: number | string;
  /** Texts. */
  locale?: Partial<typeof DEFAULT_LOCALE>;
}

const DEFAULT_LOCALE = { label: 'Comparison position', before: 'Before', after: 'After' };
const ICONS = { ChevronDown, ChevronLeft, ChevronRight, ChevronUp };

/**
 * Two versions of the same view on top of each other, with a divider to slide between them: a map or
 * aerial photo before and after, a video before and after editing, a document revision, a design change.
 * Both layers keep the same size and position, so they line up exactly.
 * Defaults for every Compare can come from <ConfigProvider components={{ Compare: {...} }}>.
 */
export default function Compare(props: CompareProps) {
  const {
    before,
    after,
    value: valueProp,
    defaultValue = 50,
    onChange,
    layout = 'horizontal',
    trigger = 'drag',
    step = 1,
    handle = false,
    beforeLabel,
    afterLabel,
    height,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Compare', props);
  const slot = slots('compare', { className, style, classNames, styles });
  const locale = useComponentLocale('Compare', DEFAULT_LOCALE, localeProp);
  const icons = useIcons(ICONS);
  const vertical = layout === 'vertical';
  const root = useRef<HTMLDivElement>(null);
  const [inner, setInner] = useState(() => comparePercent(defaultValue));
  const [dragging, setDragging] = useState(false);
  // read by pointermove: a move right after the press comes before the re-render
  const held = useRef(false);
  // where a press on the area started: released close by, it is a tap that moves the divider there
  const press = useRef<{ id: number; x: number; y: number } | null>(null);
  const value = valueProp === undefined ? inner : comparePercent(valueProp);

  const move = (next: number) => {
    if (next === value) return;
    if (valueProp === undefined) setInner(next);
    onChange?.(next);
  };
  const fromPointer = (e: PointerEvent) => {
    const box = root.current?.getBoundingClientRect();
    if (box) move(pointerPercent(e.clientX, e.clientY, box, layout));
  };

  const onHandleDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    e.currentTarget.focus();
    held.current = true;
    setDragging(true);
  };
  const stop = () => {
    held.current = false;
    setDragging(false);
  };
  const onAreaDown = (e: PointerEvent<HTMLDivElement>) => {
    rest.onPointerDown?.(e);
    press.current = e.button === 0 && !compareTapIgnored(e.target, root.current) ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
  };
  const onAreaUp = (e: PointerEvent<HTMLDivElement>) => {
    rest.onPointerUp?.(e);
    const p = press.current;
    press.current = null;
    if (p && p.id === e.pointerId && compareIsTap(p.x, p.y, e.clientX, e.clientY)) fromPointer(e);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = compareKey(e.key, value, step, layout);
    if (next === null) return;
    e.preventDefault();
    move(next);
  };

  const pos = `${value}%`;
  // glide to a new position (buttons, value, keys); none while dragging or following the pointer
  const motion = compareMotion(!dragging && trigger !== 'hover');
  const label = (side: 'before' | 'after', text: ReactNode) =>
    text == null || text === '' ? null : (
      <span aria-hidden="true" {...slot('label', compareLabelClass(side, layout, compareLabelHidden(side, value)))}>
        {text}
      </span>
    );

  return (
    <div
      ref={root}
      {...rest}
      {...slot('root', COMPARE_ROOT, height != null ? { height } : undefined)}
      onPointerMove={trigger === 'hover' ? fromPointer : undefined}
      onPointerDown={onAreaDown}
      onPointerUp={onAreaUp}
      onPointerCancel={(e) => {
        rest.onPointerCancel?.(e);
        press.current = null;
      }}
    >
      <div {...slot('after', COMPARE_AFTER)}>{after}</div>
      <div {...slot('before', cx(COMPARE_BEFORE, motion), { clipPath: compareClip(value, layout) })}>{before}</div>
      {label('before', beforeLabel)}
      {label('after', afterLabel)}
      <div {...slot('divider', cx(compareDividerClass(layout), motion), vertical ? { top: pos } : { left: pos })}>
        <div
          role="slider"
          tabIndex={0}
          aria-label={compareName(locale.label, beforeLabel, afterLabel)}
          aria-orientation={vertical ? 'vertical' : 'horizontal'}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(value)}
          aria-valuetext={compareValueText(value, beforeLabel, afterLabel, locale)}
          onPointerDown={onHandleDown}
          onPointerMove={(e) => {
            if (!held.current) return;
            e.stopPropagation(); // the root follows a hovering pointer too: one change per move
            fromPointer(e);
          }}
          onPointerUp={stop}
          onPointerCancel={stop}
          onKeyDown={onKey}
          {...slot('handle', compareHandleClass(layout, dragging, handle))}
        >
          {!handle ? null : vertical ? (
            <>
              <icons.ChevronUp aria-hidden="true" />
              <icons.ChevronDown aria-hidden="true" />
            </>
          ) : (
            <>
              <icons.ChevronLeft aria-hidden="true" />
              <icons.ChevronRight aria-hidden="true" />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
