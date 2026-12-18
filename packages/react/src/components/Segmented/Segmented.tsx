import { useId, useLayoutEffect, useRef, useState } from 'react';
import {
  SEGMENTED_ICON,
  SEGMENTED_LABEL,
  segmentedItemClass,
  segmentedOptions,
  segmentedRootClass,
  segmentedThumbClass,
  segmentedValue,
} from '@klaveriuzent/essential-ui-core/recipes/segmented.js';
import type { SegmentedPart, SegmentedShape, SegmentedSize, SegmentedValue } from '@klaveriuzent/essential-ui-core/recipes/segmented.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import { useConfig } from '../ConfigProvider/context.ts';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';

export type { SegmentedPart, SegmentedShape, SegmentedSize, SegmentedValue };

/** One option of a Segmented as an object. */
export interface SegmentedOptionType<V extends SegmentedValue = SegmentedValue> {
  value: V;
  /** Text; without it and without an icon the value is shown. */
  label?: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  /** Native tooltip text (also the accessible name of an icon-only option). */
  title?: string;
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
  /** Another option was chosen. */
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

  const [inner, setInner] = useState<SegmentedValue | undefined>(defaultValue);
  const current = segmentedValue(options, valueProp !== undefined ? valueProp : inner);

  // the thumb slides between the measured positions of the options
  const rootRef = useRef<HTMLDivElement>(null);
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
    const ro = new ResizeObserver(place);
    ro.observe(root);
    // an option whose label changed size moves the thumb too, even when the group keeps its size
    root.querySelectorAll(':scope > label').forEach((item) => ro.observe(item));
    return () => ro.disconnect();
  }, [current, optionsKey, vertical, block, size]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = (v: SegmentedValue) => {
    if (v === current) return;
    if (valueProp === undefined) setInner(v);
    onChange?.(v as V);
  };

  return (
    <div
      ref={rootRef}
      role="radiogroup"
      aria-disabled={disabled || undefined}
      aria-orientation={vertical ? 'vertical' : undefined}
      {...rest}
      {...slot('root', segmentedRootClass({ block, vertical, disabled, shape }))}
    >
      {thumb && <span aria-hidden="true" {...slot('thumb', segmentedThumbClass(shape), thumb)} />}
      {options.map((o) => {
        const active = o.value === current;
        const off = disabled || o.disabled;
        const iconOnly = o.icon !== undefined && (o.label === undefined || o.label === null || o.label === '');
        return (
          <label
            key={String(o.value)}
            title={o.title}
            {...slot('item', segmentedItemClass({ size, active, disabled: off, block, vertical, thumbReady: !!thumb, shape }) + (o.className ? ` ${o.className}` : ''))}
          >
            <input
              type="radio"
              className="sr-only"
              name={name}
              value={String(o.value)}
              checked={active}
              disabled={off}
              aria-label={iconOnly ? o.title : undefined}
              onChange={() => choose(o.value)}
            />
            {o.icon !== undefined && <span {...slot('icon', SEGMENTED_ICON)}>{o.icon}</span>}
            {!iconOnly && <span {...slot('label', SEGMENTED_LABEL)}>{o.label as ReactNode}</span>}
          </label>
        );
      })}
    </div>
  );
}
