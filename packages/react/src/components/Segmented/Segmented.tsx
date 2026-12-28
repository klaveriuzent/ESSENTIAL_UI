import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  SEGMENTED_ICON,
  segmentedEdgeMask,
  segmentedEdgeValue,
  segmentedIconName,
  segmentedIconOnly,
  segmentedItemClass,
  segmentedLabelClass,
  segmentedOptions,
  segmentedRevealLeft,
  segmentedRootClass,
  segmentedThumbClass,
  segmentedValue,
} from '@klaveriuzent/essential-ui-core/recipes/segmented.js';
import type { SegmentedPart, SegmentedShape, SegmentedSize, SegmentedValue } from '@klaveriuzent/essential-ui-core/recipes/segmented.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import { useConfig } from '../ConfigProvider/context.ts';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';

export type { SegmentedPart, SegmentedShape, SegmentedSize, SegmentedValue };

/** One option of a Segmented as an object. */
export interface SegmentedOptionType<V extends SegmentedValue = SegmentedValue> {
  value: V;
  /** Text; without it and without an icon the value is shown. */
  label?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  /**
   * Native tooltip text (also the accessible name of an icon-only option; without it the value is the name).
   * A visible text label is better: a tooltip does not show on focus or touch.
   */
  title?: string;
  /** With disabled: why the option cannot be chosen. Screen readers read it as the option's description; it is also the tooltip. */
  disabledReason?: string;
  className?: string;
}

export interface SegmentedProps<V extends SegmentedValue = SegmentedValue>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'onChange' | 'defaultValue'>,
    PartProps<SegmentedPart> {
  /** The options: plain values, or objects with label / icon / disabled. */
  options: (V | SegmentedOptionType<V>)[];
  /** The chosen value (controlled). */
  value?: V;
  /** The value chosen at first. @default the first option */
  defaultValue?: V;
  /**
   * Another option was chosen. Every arrow key press chooses (and calls this), so delay heavy loading
   * (debounce) when the choice fetches data.
   */
  onChange?: (value: V) => void;
  /** Fill the width of the parent; options share it evenly. @default false */
  block?: boolean;
  /** All options disabled. */
  disabled?: boolean;
  /** Height and text size. @default 'middle' */
  size?: SegmentedSize;
  /** Options stacked from top to bottom. @default false */
  vertical?: boolean;
  /** Same as vertical="true" when 'vertical'. */
  orientation?: 'horizontal' | 'vertical';
  /** Corners: default (slightly rounded) or round (pill). @default 'default' */
  shape?: SegmentedShape;
  /** Name of the radio inputs (for a native form). @default a unique name */
  name?: string;
}

// developer warnings, once per message per page
const warned = new Set<string>();
function warnOnce(message: string) {
  if (warned.has(message) || typeof console === 'undefined') return;
  const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.NODE_ENV;
  if (env === 'production') return;
  warned.add(message);
  console.warn(`essential-ui Segmented: ${message}`);
}

/**
 * A row of options in one track, for switching between views or periods (List / Board,
 * Day / Week / Month). The chosen option sits on a thumb that slides to the next choice.
 * Works like a radio group: arrow keys move the choice, screen readers read it as one.
 * Defaults for every Segmented can come from <ConfigProvider components={{ Segmented: {...} }}>.
 */
export default function Segmented<V extends SegmentedValue = SegmentedValue>(props: SegmentedProps<V>) {
  const config = useConfig();
  const {
    options: optionsProp,
    value: valueProp,
    defaultValue,
    onChange,
    block = false,
    disabled: disabledProp,
    size: sizeProp,
    vertical: verticalProp,
    orientation,
    shape = 'default',
    name: nameProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Segmented', props);
  const size = sizeProp ?? config.componentSize ?? 'middle';
  const disabled = disabledProp ?? config.componentDisabled ?? false;
  const vertical = verticalProp ?? orientation === 'vertical';
  const autoName = useId();
  const name = nameProp ?? autoName;
  const slot = slots('segmented', { className, style, classNames, styles });
  const options = segmentedOptions<ReactNode, ReactNode>(optionsProp as (SegmentedValue | SegmentedOptionType)[]);
  const ariaLabel = (rest as { 'aria-label'?: string })['aria-label'];
  const ariaLabelledBy = (rest as { 'aria-labelledby'?: string })['aria-labelledby'];
  const unnamedIcons = options.filter((o) => segmentedIconOnly(o) && !o.title?.trim()).map((o) => String(o.value)).join(', ');
  // a group without a name, or an icon without a name, is a developer mistake: a console warning
  useEffect(() => {
    if (!ariaLabel?.trim() && !ariaLabelledBy?.trim()) warnOnce('give the group a name with aria-label or aria-labelledby, so screen readers say what the options choose.');
  }, [ariaLabel, ariaLabelledBy]);
  useEffect(() => {
    if (unnamedIcons) warnOnce(`icon-only options without a title (${unnamedIcons}) are named by their value; add a label or a title.`);
  }, [unnamedIcons]);

  const [inner, setInner] = useState<SegmentedValue | undefined>(defaultValue);
  const current = segmentedValue(options, valueProp !== undefined ? valueProp : inner);

  const rootRef = useRef<HTMLDivElement>(null);
  // a row wider than its parent scrolls sideways: the chosen option is scrolled into view (only the row, not
  // the page), and a faded edge shows where more options are hidden
  const scrolls = !vertical && !block;
  const [mask, setMask] = useState('');
  const edge = () => {
    const root = rootRef.current;
    if (!root) return;
    const next = scrolls ? segmentedEdgeMask(root.scrollLeft, root.scrollWidth, root.clientWidth) : '';
    setMask((m) => (m === next ? m : next));
  };
  // the thumb slides between the measured positions of the options
  const [thumb, setThumb] = useState<CSSProperties | null>(null);
  // measure again when the options change (order, text labels); other label changes reach the ResizeObserver
  const optionsKey = options.map((o) => `${String(o.value)}:${typeof o.label === 'string' || typeof o.label === 'number' ? o.label : ''}`).join('|');
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const place = () => {
      const index = options.findIndex((o) => o.value === current);
      const item = root.querySelectorAll<HTMLElement>(':scope > label')[index];
      setThumb(item ? { left: item.offsetLeft, top: item.offsetTop, width: item.offsetWidth, height: item.offsetHeight } : null);
    };
    place();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      place();
      edge();
    });
    ro.observe(root);
    // an option whose label changed size moves the thumb too, even when the group keeps its size
    root.querySelectorAll(':scope > label').forEach((item) => ro.observe(item));
    return () => ro.disconnect();
  }, [current, optionsKey, vertical, block, size]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !scrolls) {
      setMask('');
      return;
    }
    const index = options.findIndex((o) => o.value === current);
    const item = root.querySelectorAll<HTMLElement>(':scope > label')[index];
    if (item && root.scrollWidth > root.clientWidth) {
      const left = segmentedRevealLeft(root.scrollLeft, root.clientWidth, item.offsetLeft, item.offsetWidth);
      if (left !== root.scrollLeft) root.scrollLeft = left;
    }
    edge();
    root.addEventListener('scroll', edge, { passive: true });
    return () => root.removeEventListener('scroll', edge);
  }, [current, optionsKey, scrolls, size]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (v: SegmentedValue) => {
    if (v === current) return;
    if (valueProp === undefined) setInner(v);
    onChange?.(v as V);
  };

  // Home / End choose the first / last enabled option (the arrow keys are the radios' own)
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    (rest as { onKeyDown?: (e: KeyboardEvent<HTMLDivElement>) => void }).onKeyDown?.(e);
    if (e.defaultPrevented || disabled || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (!(e.target instanceof HTMLInputElement) || e.target.name !== name) return;
    const v = segmentedEdgeValue(options, e.key);
    if (v === undefined) return;
    e.preventDefault();
    const index = options.findIndex((o) => o.value === v);
    rootRef.current?.querySelectorAll<HTMLInputElement>(':scope > label > input')[index]?.focus();
    choose(v);
  };
  const idBase = useId();

  return (
    <div
      ref={rootRef}
      role="radiogroup"
      aria-disabled={disabled || undefined}
      aria-orientation={vertical ? 'vertical' : undefined}
      {...rest}
      onKeyDown={onKeyDown}
      {...slot('root', segmentedRootClass({ block, vertical, disabled, shape }), mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined)}
    >
      {thumb && <span aria-hidden="true" {...slot('thumb', segmentedThumbClass(shape), thumb)} />}
      {options.map((o, i) => {
        const active = o.value === current;
        const off = disabled || o.disabled;
        const iconOnly = segmentedIconOnly(o);
        const reasonId = o.disabledReason ? `${idBase}-reason-${i}` : undefined;
        return (
          <Fragment key={String(o.value)}>
            <label
              title={o.title ?? o.disabledReason}
              {...slot('item', segmentedItemClass({ size, active, disabled: off, block, vertical, thumbReady: !!thumb, shape }) + (o.className ? ` ${o.className}` : ''))}
            >
              <input
                type="radio"
                className="sr-only"
                name={name}
                value={String(o.value)}
                checked={active}
                disabled={off}
                aria-label={segmentedIconName(o)}
                aria-describedby={reasonId}
                onChange={() => choose(o.value)}
              />
              {o.icon !== undefined && o.icon !== null && <span {...slot('icon', SEGMENTED_ICON)}>{o.icon}</span>}
              {!iconOnly && <span {...slot('label', segmentedLabelClass({ block, vertical }))}>{o.label as ReactNode}</span>}
            </label>
            {/* outside the label, so the reason is the radio's description and not part of its name */}
            {reasonId && (
              <span id={reasonId} className="sr-only">
                {o.disabledReason}
              </span>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
