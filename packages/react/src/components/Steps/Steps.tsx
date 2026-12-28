import { useLayoutEffect, useRef, useState } from 'react';
import { Check, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import {
  STEPS_NARROW_PX,
  STEPS_PARTS,
  stepActionClass,
  stepBarFillClass,
  stepBarLabelClass,
  stepBarTitleClass,
  stepBarTrackClass,
  stepCircleClass,
  stepConnectorClass,
  stepCustomIconClass,
  stepDescriptionClass,
  stepDotClass,
  stepIconBoxClass,
  stepItemClass,
  stepMarkClass,
  stepMoveTiming,
  stepMoveVars,
  stepStatusOf,
  stepTitleClass,
  stepVerticalTextClass,
  stepsRootClass,
} from '@klaveriuzent/essential-ui-core/recipes/steps.js';
import type { StepStatus } from '@klaveriuzent/essential-ui-core/recipes/steps.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import type { PartProps, SlotProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { CSSProperties, HTMLAttributes, Key, KeyboardEvent, ReactNode, RefObject } from 'react';

/** Parts of Steps (classNames / styles keys; data-slot="steps-<part>"). */
export type StepsPart = 'root' | 'item' | 'icon' | 'title' | 'subtitle' | 'description' | 'connector' | 'bar' | 'bar-fill' | 'label';

export type { StepStatus };

/** One step of Steps. */
export interface StepItem {
  /** React key; the index when left out */
  key?: Key;
  /** Title */
  title?: ReactNode;
  /** Small note after the title */
  subTitle?: ReactNode;
  /** Description under the title */
  description?: ReactNode;
  /** Force the status of this step */
  status?: StepStatus;
  /** Replaces the numbered circle */
  icon?: ReactNode;
  /** Not clickable. @default false */
  disabled?: boolean;
  /** Extra class for this step only */
  className?: string;
  /** Extra style for this step only */
  style?: CSSProperties;
}

/** What a progressDot function gets besides the dot. */
export interface StepsDotInfo {
  index: number;
  status: StepStatus;
  title: ReactNode;
  description: ReactNode;
}

export interface StepsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'className' | 'style' | 'children'>, PartProps<StepsPart> {
  /** Step list. @default [] */
  items?: StepItem[];
  /** Step in progress (0-based). @default 0 */
  current?: number;
  /** Status of the current step. @default 'process' */
  status?: StepStatus;
  /** Makes the steps clickable */
  onChange?: (current: number) => void;
  /** Layout direction. @default 'horizontal' */
  direction?: 'horizontal' | 'vertical';
  /** Text beside or under the icons. @default 'horizontal' */
  labelPlacement?: 'horizontal' | 'vertical';
  /** Size. @default 'default' */
  size?: 'default' | 'small';
  /** Dots instead of numbers. A function draws each dot itself: (dot, { index, status, title, description }). @default false */
  progressDot?: boolean | ((dot: ReactNode, info: StepsDotInfo) => ReactNode);
  /** bar: each step is a segment of a progress bar with a "Step N" caption (horizontal only); numbered: numbered circles joined by lines ('default' is an older name for numbered). @default 'bar'; 'numbered' when vertical, narrow, or progressDot */
  type?: 'bar' | 'numbered' | 'default';
  /** Caption above each title in the bar type. @default the locale's stepLabel, (n) => `Step ${n}` */
  stepLabel?: (n: number) => ReactNode;
  /** This component's texts (bar caption, the status words read by screen readers); can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Steps'>;
  /** Starting number - 1. @default 0 */
  initial?: number;
  /** Turns vertical below 532px wide. @default true */
  responsive?: boolean;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, X };

const DEFAULT_LOCALE = {
  // bar type: the caption above each title
  stepLabel: (n: number) => `Step ${n}`,
  // read after each step's title by screen readers
  finish: 'Finished',
  process: 'In progress',
  wait: 'Not started',
  error: 'Failed',
};

const ARROW_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];

/** Arrow keys, Home and End move the focus between the clickable steps (not the current or disabled ones). */
function onStepsKeyDown(e: KeyboardEvent<HTMLDivElement>) {
  if (!ARROW_KEYS.includes(e.key)) return;
  const all = [...e.currentTarget.querySelectorAll<HTMLButtonElement>(':scope > [role="listitem"] > button')];
  const usable = (b: HTMLButtonElement) => !b.disabled && b.getAttribute('aria-disabled') !== 'true';
  const at = all.indexOf(document.activeElement as HTMLButtonElement);
  if (!all.some(usable) || (at < 0 && e.key !== 'Home' && e.key !== 'End')) return;
  e.preventDefault();
  let next: HTMLButtonElement | undefined;
  if (e.key === 'Home') next = all.find(usable);
  else if (e.key === 'End') next = all.findLast(usable);
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = all.slice(0, at).findLast(usable);
  else next = all.slice(at + 1).find(usable);
  next?.focus();
}

/** Becomes true when the element is narrower than `px` (horizontal steps turn vertical below 532px). */
function useNarrow(ref: RefObject<HTMLElement | null>, px: number, enabled: boolean): boolean {
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    if (!enabled || !ref.current) return;
    const ro = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width < px));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref, px, enabled]);
  return enabled && narrow;
}

function StepIcon({ status, index, icon, small, dot }: { status: StepStatus; index: number; icon?: ReactNode; small: boolean; dot: boolean }) {
  const { Check, X } = useIcons(ICONS);
  if (dot) {
    return <span className={stepDotClass(status)} />;
  }
  if (icon) {
    return (
      <span className={stepCustomIconClass(status, small)}>{icon}</span>
    );
  }
  return (
    <span className={stepCircleClass(status, small)}>
      {status === 'finish' ? <Check className={stepMarkClass(small)} /> : status === 'error' ? <X className={stepMarkClass(small)} /> : index + 1}
    </span>
  );
}

/**
 * Progress through a sequence of steps.
 *
 * @param {{title, description?, subTitle?, status?, icon?, disabled?, className?, style?}[]} items
 * @param {number} current                      index of the current step (0-based)
 * @param {'wait'|'process'|'finish'|'error'} status   status of the current step
 * @param {'horizontal'|'vertical'} direction
 * @param {'horizontal'|'vertical'} labelPlacement     labels beside or below the icons (horizontal only)
 * @param {'default'|'small'} size
 * @param {boolean|(dot, info) => ReactNode} progressDot   dots instead of numbered circles; a function draws
 *                                              each dot: (dot, { index, status, title, description })
 * @param {'bar'|'numbered'} type               bar (default when horizontal): each step is a segment of one
 *                                              progress bar with a small "Step N" caption and the title below
 *                                              it; the current step is half filled. numbered = numbered circles
 *                                              joined by lines (default when vertical, narrow or progressDot)
 * @param {(n) => ReactNode} stepLabel          bar: caption above each title, default the locale's (n => `Step ${n}`)
 * @param {object} locale                       texts: stepLabel, and the status words read after each title
 *                                              (finish, process, wait, error)
 * @param {(current) => void} onChange          makes steps clickable
 * @param {number} initial                      number shown on the first step - 1
 * @param {boolean} responsive                  switch to vertical when narrower than 532px
 * @param {object} classNames / styles          class / style per part: root, item, icon, title, subtitle,
 *                                              description, connector, bar, bar-fill, label
 *                                              (parts carry data-slot="steps-<part>")
 * Defaults can come from <ConfigProvider components={{ Steps: {...} }}>.
 */
export default function Steps(props: StepsProps) {
  const {
    items = [],
    current = 0,
    status = 'process',
    direction = 'horizontal',
    labelPlacement = 'horizontal',
    size = 'default',
    progressDot = false,
    type: typeProp,
    stepLabel: stepLabelProp,
    locale: localeProp,
    onChange,
    initial = 0,
    responsive = true,
    className,
    style,
    classNames,
    styles,
    ...rest
  } = useComponentProps('Steps', props);
  const slot = slots('steps', { className, style, classNames, styles });
  const locale = useComponentLocale('Steps', DEFAULT_LOCALE, localeProp);
  const stepLabel = stepLabelProp ?? locale.stepLabel;
  const { X: Cross } = useIcons(ICONS);
  const ref = useRef<HTMLDivElement>(null);
  const narrow = useNarrow(ref, STEPS_NARROW_PX, responsive && direction === 'horizontal');
  const vertical = direction === 'vertical' || narrow;
  const below = !vertical && (labelPlacement === 'vertical' || !!progressDot);
  const small = size === 'small';

  const statusOf = (item: StepItem, i: number): StepStatus => stepStatusOf(item.status, i, current, status);
  // the last move of the current step: its parts change one step after another in that direction
  const move = useRef({ from: current, to: current });
  if (move.current.to !== current) move.current = { from: move.current.to, to: current };
  const { from } = move.current;
  // the step's own className / style go on its item element, with the timing of the move as CSS variables
  const itemSlot = (item: StepItem, i: number, base: string): SlotProps => {
    const p = slot('item', cx(base, item.className));
    p.style = { ...(stepMoveVars(stepMoveTiming(from, current, i)) as CSSProperties), ...p.style, ...item.style };
    return p;
  };

  // Clickable steps are buttons. The current one stays a button too (aria-disabled, out of the Tab order): the same
  // element keeps its CSS transitions when the current step moves, and keeps focus after a click. A disabled step is a
  // disabled button. Without onChange the steps are plain boxes.
  const actionProps = (item: StepItem, i: number, clickable: boolean) =>
    onChange
      ? {
          type: 'button' as const,
          onClick: clickable ? () => onChange(i) : undefined,
          tabIndex: clickable ? undefined : -1,
          disabled: item.disabled || undefined,
          'aria-disabled': !item.disabled && i === current ? true : undefined,
        }
      : {};
  const statusText = (st: StepStatus) => <span className={STEPS_PARTS.status}>{locale[st]}</span>;

  // the bar look is horizontal only: vertical, narrow and dot steps use the numbered look
  const type = typeProp === 'default' ? 'numbered' : (typeProp ?? (vertical || progressDot ? 'numbered' : 'bar'));

  if (type === 'bar') {
    return (
      <div ref={ref} role="list" onKeyDown={onChange ? onStepsKeyDown : undefined} {...rest} {...slot('root', STEPS_PARTS.barRoot)}>
        {items.map((item, i) => {
          const st = statusOf(item, i);
          const clickable = !!onChange && !item.disabled && i !== current;
          const Tag = onChange ? 'button' : 'div';
          return (
            <div key={item.key ?? i} role="listitem" aria-current={i === current ? 'step' : undefined} {...itemSlot(item, i, STEPS_PARTS.barItem)}>
              <Tag {...actionProps(item, i, clickable)} className={stepActionClass({ clickable, disabled: item.disabled, bar: true })}>
                <span {...slot('bar', stepBarTrackClass(st, small))}>
                  {/* track + fill: done = full, current = half, error = full red, waiting = empty */}
                  <span {...slot('bar-fill', stepBarFillClass(st))} />
                </span>
                <span {...slot('label', stepBarLabelClass(st))}>
                  {st === 'error' && <Cross aria-hidden="true" className={STEPS_PARTS.barErrorIcon} />}
                  {stepLabel(i + 1 + initial)}
                </span>
                <span {...slot('title', stepBarTitleClass(st, small))}>{item.title}</span>
                {statusText(st)}
                {item.description && (
                  <span {...slot('description', stepDescriptionClass(st))}>{item.description}</span>
                )}
              </Tag>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={ref} role="list" onKeyDown={onChange ? onStepsKeyDown : undefined} {...rest} {...slot('root', stepsRootClass(vertical))}>
      {items.map((item, i) => {
        const st = statusOf(item, i);
        const last = i === items.length - 1;
        const doneLine = statusOf(item, i) === 'finish';
        const clickable = !!onChange && !item.disabled && i !== current;
        const Tag = onChange ? 'button' : 'div';
        let mark: ReactNode = <StepIcon status={st} index={i + initial} icon={item.icon} small={small} dot={!!progressDot} />;
        if (typeof progressDot === 'function') mark = progressDot(mark, { index: i, status: st, title: item.title, description: item.description });
        const icon = <span {...slot('icon', stepIconBoxClass(small))}>{mark}</span>;
        const title = (
          <span {...slot('title', stepTitleClass(st, small))}>
            {item.title}
            {item.subTitle && <span {...slot('subtitle', STEPS_PARTS.subtitle)}>{item.subTitle}</span>}
          </span>
        );
        const status = statusText(st);
        const description = item.description && (
          <span {...slot('description', stepDescriptionClass(st, below))}>
            {item.description}
          </span>
        );

        const body = vertical ? (
          // vertical: icon column with a line down to the next step
          <span className={STEPS_PARTS.verticalBody}>
            <span className={STEPS_PARTS.verticalRail}>
              {icon}
              {!last && <span {...slot('connector', stepConnectorClass('vertical', doneLine))} />}
            </span>
            <span className={stepVerticalTextClass(last)}>
              {title}
              {status}
              {description}
            </span>
          </span>
        ) : below ? (
          // labels below the icons: line between icons, text centered underneath
          <span className={STEPS_PARTS.belowBody}>
            <span className={STEPS_PARTS.belowRail}>
              {i > 0 && <span {...slot('connector', stepConnectorClass('before', statusOf(items[i - 1], i - 1) === 'finish'))} />}
              {icon}
              {!last && <span {...slot('connector', stepConnectorClass('after', doneLine))} />}
            </span>
            <span className={STEPS_PARTS.belowText}>
              {title}
              {status}
              {description}
            </span>
          </span>
        ) : (
          // default: icon, title, then a line filling the rest of the row
          <span className={STEPS_PARTS.rowBody}>
            {icon}
            <span className={STEPS_PARTS.rowText}>
              <span className={STEPS_PARTS.rowTitleLine}>
                <span className={STEPS_PARTS.rowTitle}>
                  {title}
                  {status}
                </span>
                {!last && <span {...slot('connector', stepConnectorClass('row', doneLine, small))} />}
              </span>
              {description}
            </span>
          </span>
        );

        return (
          <div
            key={item.key ?? i}
            role="listitem"
            aria-current={i === current ? 'step' : undefined}
            {...itemSlot(item, i, stepItemClass({ vertical, below, last }))}
          >
            <Tag {...actionProps(item, i, clickable)} className={stepActionClass({ clickable, disabled: item.disabled })}>
              {body}
            </Tag>
          </div>
        );
      })}
    </div>
  );
}
