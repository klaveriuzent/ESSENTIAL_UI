/*
 * <eui-steps>: the Steps component as a custom element (progress through a sequence of steps).
 *   <eui-steps current="1" items='[{"title":"Request"},{"title":"Approval","description":"Manager"},{"title":"Order"}]'></eui-steps>
 *   <eui-steps direction="vertical" current="2" status="error" items='...'></eui-steps>
 *   <eui-steps clickable type="numbered" label-placement="vertical" items='...'></eui-steps>
 *
 * Props (same names as React): items (JSON: { title, subTitle, description, status ('wait' | 'process'
 * | 'finish' | 'error'), icon (built-in icon name, or a DOM node as a property), disabled, key,
 * className, style }[]), current (0-based, default 0), status (of the current step, default 'process'),
 * direction ('horizontal' | 'vertical'), label-placement ('horizontal' | 'vertical': text beside or
 * below the icons), size ('default' | 'small'), progress-dot (dots instead of numbers; as a property also
 * a function (dot, { index, status, title, description }) -> Node), type ('bar': each step a segment of
 * one progress bar with a "Step N" caption, the default when horizontal; 'numbered' (or 'default'):
 * circles joined by lines, the default when vertical, narrow or with dots), step-label (the bar caption:
 * a text where {n} is the number, or as a property a function n -> string | Node; default the locale's
 * stepLabel, "Step {n}"), initial (number of the first step - 1), responsive (default true: vertical below
 * 532px wide), percent (0-100: progress of the current step, a ring around its circle or the bar's fill),
 * clickable, locale (JSON: { stepLabel ("Langkah {n}"), finish, process, wait, error }: the bar caption
 * and the status words read after each title by screen readers).
 *
 * Events: change { current }: a step was clicked (clickable steps only; not the current or disabled
 * ones). Cancelable: when no listener cancels it the element moves there itself; frameworks that bind
 * `current` cancel it and set `current`. A new `current` (attribute or property) moves it there.
 * Keyboard: clickable steps are buttons (Tab, Enter, Space); the arrow keys, Home and End move between them.
 * A disabled step is a disabled button. The current step has aria-current="step". Each step's status is
 * also in words (screen readers); a failed step differs from a finished one without color too (a cross in
 * the bar caption, a diamond dot).
 *
 * Parts (data-slot="steps-<part>", classNames / styles keys): root, item, icon, title, subtitle,
 * description, connector, bar, bar-fill, label, progress.
 *
 * A change of step is animated, forward and back, like the React component: the steps are drawn anew, so
 * each changed part plays from its old look to the new one (colors, a connector line filling or emptying,
 * the bar's fill). Not with the system "reduce motion" setting.
 */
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
  stepStatusOf,
  stepTitleClass,
  stepVerticalTextClass,
  stepsRootClass,
} from '@klaveriuzent/essential-ui-core/recipes/steps.js';
import type { StepMoveTiming, StepStatus } from '@klaveriuzent/essential-ui-core/recipes/steps.js';
import { Check, X } from '@klaveriuzent/essential-ui-core/icons.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import stepsTexts from '@klaveriuzent/essential-ui-core/locale/en_US/Steps.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, setStyle, svgIcon } from './dom.ts';
import type { Child, StyleMap } from './dom.ts';
import { icon as builtInIcon } from './icons.ts';

export type { StepStatus };

/** One step of <eui-steps items>. */
export interface StepItem {
  key?: string | number;
  title?: string | Node;
  subTitle?: string | Node;
  description?: string | Node;
  /** forces the status of this step */
  status?: StepStatus;
  /** a built-in icon name (or a DOM node, from JavaScript) replacing the numbered circle */
  icon?: string | Node;
  /** not clickable */
  disabled?: boolean;
  /** extra class / style of this step's item part */
  className?: string;
  style?: Record<string, string | number>;
}

/** What a progressDot function gets besides the dot. */
export interface StepsDotInfo {
  index: number;
  status: StepStatus;
  title: string | Node | undefined;
  description: string | Node | undefined;
}

/** The Steps texts (locale prop). */
export interface StepsLocale {
  /** the bar caption: a text where {n} is the number, or (from JavaScript) a function */
  stepLabel?: string | ((n: number) => string);
  /** status words read after each title */
  finish?: string;
  process?: string;
  wait?: string;
  error?: string;
}

/** detail of the change event */
export interface StepsChangeDetail {
  current: number;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];

export class EuiSteps extends EuiElement {
  static override part = 'steps';
  static override preset = 'Steps';
  static override defaultTexts = { Steps: stepsTexts };
  static override events = {
    change: "import('./steps.js').StepsChangeDetail",
  } satisfies EventDefs;
  static override props = {
    items: { type: 'json', tsType: "import('./steps.js').StepItem[]" },
    current: { type: 'number' },
    status: { type: 'string', default: 'process', tsType: "import('./steps.js').StepStatus" },
    direction: { type: 'string', default: 'horizontal', tsType: "'horizontal' | 'vertical'" },
    labelPlacement: { type: 'string', attribute: 'label-placement', default: 'horizontal', tsType: "'horizontal' | 'vertical'" },
    size: { type: 'string', default: 'default', tsType: "'default' | 'small'" },
    progressDot: { type: 'boolean', attribute: 'progress-dot', default: false, tsType: "boolean | ((dot: Node, info: import('./steps.js').StepsDotInfo) => Node)" },
    type: { type: 'string', tsType: "'bar' | 'numbered' | 'default'" },
    stepLabel: { type: 'string', attribute: 'step-label', tsType: 'string | ((n: number) => string | Node)' },
    initial: { type: 'number', default: 0 },
    responsive: { type: 'boolean', default: true },
    percent: { type: 'number' },
    clickable: { type: 'boolean', default: false },
    locale: { type: 'json', tsType: "import('./steps.js').StepsLocale" },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts)
  declare items: StepItem[] | undefined;
  declare current: number | undefined;
  declare status: StepStatus;
  declare direction: 'horizontal' | 'vertical';
  declare labelPlacement: 'horizontal' | 'vertical';
  declare size: 'default' | 'small';
  declare progressDot: boolean | ((dot: Node, info: StepsDotInfo) => Node);
  declare type: 'bar' | 'numbered' | 'default' | undefined;
  declare stepLabel: string | ((n: number) => string | Node) | undefined;
  declare initial: number;
  declare responsive: boolean;
  declare percent: number | undefined;
  declare clickable: boolean;
  declare locale: StepsLocale | undefined;

  // Internal state
  declare _root: HTMLDivElement | undefined;
  /** the step shown as current; a new `current` prop replaces it */
  declare _current: number | undefined;
  declare _seen: number | undefined;
  /** the step drawn last time, to animate a move from there */
  declare _drawn: number | undefined;
  declare _narrow: boolean;
  declare _resize: ResizeObserver | undefined;

  override connected(): void {
    this._narrow ??= false;
    if (!this._resize && typeof ResizeObserver !== 'undefined') {
      this._resize = new ResizeObserver(([entry]) => {
        const narrow = !!entry && entry.contentRect.width > 0 && entry.contentRect.width < STEPS_NARROW_PX;
        if (narrow !== this._narrow) {
          this._narrow = narrow;
          this.requestUpdate();
        }
      });
      if (this._root) this._resize.observe(this._root);
    }
  }

  override disconnected(): void {
    this._resize?.disconnect();
    this._resize = undefined;
  }

  override render(p: ElementProps<typeof EuiSteps>): void {
    if (!this._root) {
      this._root = h('div', { attrs: { role: 'list' }, on: { keydown: (e) => this._key(e) } });
      this.own(this._root);
      this._resize?.observe(this._root);
    }
    const root = this._root;
    if (p.current !== this._seen) {
      this._seen = p.current;
      if (p.current !== undefined && Number.isFinite(p.current)) this._current = p.current;
    }
    const current = Math.trunc(this._current ?? 0);
    const items = Array.isArray(p.items) ? p.items.filter((i): i is StepItem => !!i && typeof i === 'object') : [];
    const part = this.parts(p);
    const small = p.size === 'small';
    const status = p.status ?? 'process';
    const dot = p.progressDot;
    const vertical = p.direction === 'vertical' || (p.responsive !== false && this._narrow);
    const below = !vertical && (p.labelPlacement === 'vertical' || !!dot);
    const type = p.type === 'default' ? 'numbered' : (p.type ?? (vertical || dot ? 'numbered' : 'bar'));
    const initial = Number(p.initial) || 0;
    const percent = typeof p.percent === 'number' && Number.isFinite(p.percent) ? Math.min(100, Math.max(0, p.percent)) : undefined;
    const statusOf = (i: number) => stepStatusOf(items[i]?.status, i, current, status);
    const t = this.texts('Steps', p.locale as Record<string, unknown> | undefined) as Record<string, unknown>;
    const stepLabel = p.stepLabel !== undefined && p.stepLabel !== '' ? p.stepLabel : (t.stepLabel as EuiSteps['stepLabel']);
    // focus stays on the step it was on when the steps are drawn again
    const focused = root.contains(document.activeElement) ? [...root.children].findIndex((c) => c.contains(document.activeElement)) : -1;

    this.applyPart(root, part('root', type === 'bar' ? STEPS_PARTS.barRoot : stepsRootClass(vertical)));
    const kids = items.map((item, i) => {
      const st = statusOf(i);
      const last = i === items.length - 1;
      const clickable = !!p.clickable && !item.disabled && i !== current;
      // a disabled step of clickable steps is a disabled button; the current one and plain steps are boxes
      const action = clickable
        ? h('button', { attrs: { type: 'button' }, on: { click: () => this._go(i) } })
        : p.clickable && item.disabled
          ? h('button', { attrs: { type: 'button', disabled: true } })
          : h('div');
      action.className = stepActionClass({ clickable, disabled: !!item.disabled, bar: type === 'bar' });
      const ring = i === current && percent !== undefined ? percent : undefined;

      const title = (base: string, sub = true): HTMLSpanElement => {
        const el = h('span', {}, [item.title]);
        this.applyPart(el, part('title', base));
        if (sub && item.subTitle !== undefined && item.subTitle !== '') {
          const s = h('span', {}, [item.subTitle]);
          this.applyPart(s, part('subtitle', STEPS_PARTS.subtitle));
          el.append(s);
        }
        return el;
      };
      const description = (isBelow: boolean): HTMLSpanElement | null => {
        if (item.description === undefined || item.description === '') return null;
        const el = h('span', {}, [item.description]);
        this.applyPart(el, part('description', stepDescriptionClass(st, isBelow)));
        return el;
      };
      const srPercent = ring !== undefined ? h('span', { className: 'sr-only', text: `${ring}%` }) : null;
      const srStatus = h('span', { className: STEPS_PARTS.status, text: String(t[st] ?? st) });

      if (type === 'bar') {
        const track = h('span');
        this.applyPart(track, part('bar', stepBarTrackClass(st, small)));
        const fill = h('span');
        const fillPart = part('bar-fill', stepBarFillClass(st, ring !== undefined && st === 'process'));
        if (ring !== undefined && st === 'process') fillPart.style = { ...fillPart.style, width: `${ring}%` };
        this.applyPart(fill, fillPart);
        track.append(fill);
        const label = h('span', {}, [st === 'error' ? svgIcon(X, { className: STEPS_PARTS.barErrorIcon }) : null, this._label(stepLabel, i + 1 + initial)]);
        this.applyPart(label, part('label', stepBarLabelClass(st)));
        action.replaceChildren(...[track, label, title(stepBarTitleClass(st, small), false), srStatus, description(false), srPercent].filter((n): n is HTMLSpanElement => !!n));
      } else {
        const icon = h('span', {}, [this._mark(item, i, st, small, dot, initial, ring)]);
        this.applyPart(icon, part('icon', cx(stepIconBoxClass(small), ring !== undefined && 'relative')));
        if (ring !== undefined && !dot && !item.icon) icon.append(this._ring(ring, part('progress', 'pointer-events-none absolute -inset-1 size-[calc(100%+8px)] -rotate-90 text-primary')));
        const connector = (kind: 'vertical' | 'before' | 'after' | 'row', done: boolean) => {
          const el = h('span');
          this.applyPart(el, part('connector', stepConnectorClass(kind, done, small)));
          return el;
        };
        const done = st === 'finish';
        let body: HTMLSpanElement;
        if (vertical) {
          body = h('span', { className: STEPS_PARTS.verticalBody }, [
            h('span', { className: STEPS_PARTS.verticalRail }, [icon, !last && connector('vertical', done)]),
            h('span', { className: stepVerticalTextClass(last) }, [title(stepTitleClass(st, small)), srStatus, description(false), srPercent]),
          ]);
        } else if (below) {
          body = h('span', { className: STEPS_PARTS.belowBody }, [
            h('span', { className: STEPS_PARTS.belowRail }, [i > 0 && connector('before', statusOf(i - 1) === 'finish'), icon, !last && connector('after', done)]),
            h('span', { className: STEPS_PARTS.belowText }, [title(stepTitleClass(st, small)), srStatus, description(true), srPercent]),
          ]);
        } else {
          body = h('span', { className: STEPS_PARTS.rowBody }, [
            icon,
            h('span', { className: STEPS_PARTS.rowText }, [
              h('span', { className: STEPS_PARTS.rowTitleLine }, [h('span', { className: STEPS_PARTS.rowTitle }, [title(stepTitleClass(st, small)), srStatus]), !last && connector('row', done)]),
              description(false),
              srPercent,
            ]),
          ]);
        }
        action.replaceChildren(body);
      }

      const li = h('div', { attrs: { role: 'listitem', 'aria-current': i === current ? 'step' : null } }, [action]);
      const itemPart = part('item', cx(type === 'bar' ? STEPS_PARTS.barItem : stepItemClass({ vertical, below, last }), item.className));
      if (item.style) itemPart.style = { ...itemPart.style, ...item.style };
      this.applyPart(li, itemPart);
      return li;
    });
    const before = snapshotSteps(root);
    const from = this._drawn ?? current;
    this._drawn = current;
    root.replaceChildren(...kids);
    playSteps(before, kids, (i) => stepMoveTiming(from, current, i));
    if (focused >= 0 && kids[focused]) {
      const target = kids[focused].querySelector('button:not(:disabled)') ?? kids[focused];
      if (target === kids[focused]) setAttrs(target, { tabindex: '-1' });
      (target as HTMLElement).focus();
    }
  }

  /** The bar caption of step n. */
  _label(label: EuiSteps['stepLabel'], n: number): Child {
    if (typeof label === 'function') return label(n) ?? '';
    return (typeof label === 'string' && label ? label : 'Step {n}').replace(/\{n\}/g, String(n));
  }

  /** The dot, custom icon or numbered circle of a step. */
  _mark(item: StepItem, i: number, st: StepStatus, small: boolean, dot: EuiSteps['progressDot'], initial: number, ring: number | undefined): Node {
    let mark: Node;
    if (dot) mark = h('span', { className: stepDotClass(st) });
    else if (item.icon) {
      const shown = typeof item.icon === 'string' ? builtInIcon(item.icon) : item.icon;
      mark = h('span', { className: stepCustomIconClass(st, small) }, [shown]);
    } else {
      const inner: Child = st === 'finish' ? svgIcon(Check, { className: stepMarkClass(small) }) : st === 'error' ? svgIcon(X, { className: stepMarkClass(small) }) : String(i + 1 + initial);
      mark = h('span', { className: stepCircleClass(st, small) }, [inner]);
      if (ring !== undefined) setAttrs(mark as HTMLElement, { 'aria-hidden': 'true' });
    }
    if (typeof dot === 'function') mark = dot(mark, { index: i, status: st, title: item.title, description: item.description }) ?? mark;
    return mark;
  }

  /** A ring around the current step's circle, filled to `percent`. */
  _ring(percent: number, look: { 'data-slot': string; className?: string; style?: StyleMap }): SVGSVGElement {
    const svg = document.createElementNS(SVG_NS, 'svg');
    for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true', 'data-slot': look['data-slot'] })) svg.setAttribute(k, v);
    if (look.className) svg.setAttribute('class', look.className);
    setStyle(svg, look.style);
    const circle = document.createElementNS(SVG_NS, 'circle');
    for (const [k, v] of Object.entries({ cx: '12', cy: '12', r: '11', stroke: 'currentColor', 'stroke-width': '1.5', pathLength: '100', 'stroke-dasharray': `${percent} 100`, 'stroke-linecap': 'round' })) circle.setAttribute(k, v);
    svg.append(circle);
    return svg;
  }

  /** Arrow keys, Home and End move between the clickable steps. */
  _key(e: KeyboardEvent): void {
    if (!KEYS.includes(e.key) || !this._root) return;
    const buttons = [...this._root.querySelectorAll<HTMLButtonElement>(':scope > [role="listitem"] > button:not(:disabled)')];
    if (!buttons.length) return;
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (at < 0 && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? Math.max(0, at - 1) : Math.min(buttons.length - 1, at + 1);
    buttons[next]?.focus();
  }

  /** Moves to step `i`: fires change; takes it itself unless a listener cancelled it. */
  _go(i: number): void {
    if (!this.emit('change', { current: i } satisfies StepsChangeDetail, { cancelable: true })) {
      this.requestUpdate();
      return;
    }
    this._current = i;
    this.requestUpdate();
  }
}

EuiSteps.define('eui-steps');

/**
 * What changes between two looks of the steps, per part: [selector inside a step, pseudo-element, CSS
 * properties, fill]. Like the transitions of the core recipe (recipes/steps.ts): colors fade in 300 ms, the
 * fills (connector line, bar) take the move's time per step and join into one sweep.
 */
const MORPH: [string, string | null, string[], boolean][] = [
  ['[data-slot="steps-connector"]', '::after', ['scale'], true],
  ['[data-slot="steps-icon"] > span', null, ['color', 'background-color', 'border-color', 'width', 'height'], false],
  ['[data-slot="steps-title"]', null, ['color'], false],
  ['[data-slot="steps-description"]', null, ['color'], false],
  ['[data-slot="steps-label"]', null, ['color'], false],
  ['[data-slot="steps-bar"]', null, ['background-color'], false],
  ['[data-slot="steps-bar-fill"]', null, ['width', 'background-color'], true],
];

type StepsSnapshot = Record<string, string>[][][];

const canAnimate = (): boolean =>
  typeof Element !== 'undefined' &&
  typeof Element.prototype.animate === 'function' &&
  !(typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

/** The computed values of the animated parts of every step now on screen (null on the first draw). */
function snapshotSteps(root: Element): StepsSnapshot | null {
  if (!root.isConnected || !root.children.length || !canAnimate()) return null;
  return [...root.children].map((step) =>
    MORPH.map(([selector, pseudo, props]) =>
      [...step.querySelectorAll(selector)].map((el) => {
        const cs = getComputedStyle(el, pseudo);
        return Object.fromEntries(props.map((prop) => [prop, cs.getPropertyValue(prop)]));
      })
    )
  );
}

const camel = (prop: string): string => prop.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());

/**
 * Plays each changed part of the new steps from its old values (same number of steps only), step `i` after
 * timing(i).delay; until then the part keeps its old look.
 */
function playSteps(before: StepsSnapshot | null, steps: Element[], timing: (i: number) => StepMoveTiming): void {
  if (!before || before.length !== steps.length) return;
  steps.forEach((step, i) => {
    const { delay, ms, ease } = timing(i);
    MORPH.forEach(([selector, pseudo, props, isFill], m) => {
      const old = before[i][m];
      [...step.querySelectorAll(selector)].forEach((el, k) => {
        if (!old[k]) return;
        const cs = getComputedStyle(el, pseudo);
        const from: Record<string, string> = {};
        const to: Record<string, string> = {};
        for (const prop of props) {
          const now = cs.getPropertyValue(prop);
          if (now && old[k][prop] && now !== old[k][prop]) {
            from[camel(prop)] = old[k][prop];
            to[camel(prop)] = now;
          }
        }
        if (!Object.keys(from).length) return;
        el.animate([from, to], { duration: isFill ? ms : 300, easing: isFill ? ease : 'ease', delay, fill: 'backwards', ...(pseudo ? { pseudoElement: pseudo } : {}) });
      });
    });
  });
}
