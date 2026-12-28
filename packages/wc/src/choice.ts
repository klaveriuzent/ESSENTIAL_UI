/*
 * Helpers shared by the checkbox and radio elements and their groups (not an element itself): the
 * group around a member, the options of a group, and the members' look inside a group.
 */
import { tw } from '@klaveriuzent/essential-ui-core/tw.js';
import { CHOICE_PARTS } from '@klaveriuzent/essential-ui-core/recipes/choice.js';
import type { EuiElement, HostProps, PartClassNames, PartStyles } from './base.ts';

/** A value of a checkbox or radio inside a group: text, or a number from the options. */
export type ChoiceValue = string | number;

/** One option of a checkbox or radio group. */
export interface ChoiceOption {
  /** text shown next to the box */
  label: string;
  /** the value chosen with this option */
  value: ChoiceValue;
  /** disables this option */
  disabled?: boolean;
  /** short text under the label */
  description?: string;
  /** why the option is disabled: shown under the label while it is disabled */
  disabledReason?: string;
}

/** An option given as a plain value or as { label, value, disabled }. */
export const normalizeOption = (o: ChoiceValue | ChoiceOption): ChoiceOption => (typeof o === 'object' && o !== null ? o : { label: String(o), value: o });

/** The options of a group (a JSON attribute that is not an array gives none). */
export const optionList = (options: unknown): ChoiceOption[] => (Array.isArray(options) ? (options as (ChoiceValue | ChoiceOption)[]).map(normalizeOption) : []);

/** What a group gives its members. */
export interface ChoiceGroupHost extends EuiElement {
  /** the members' shared state, or null before the group has props */
  _memberState(): { disabled: boolean; name: string | undefined; classNames: PartClassNames | undefined; styles: PartStyles | undefined; status?: string | undefined };
}

/**
 * The group element (`tag`) around `el`, once it is upgraded; null when there is none.
 */
export function groupOf<G extends ChoiceGroupHost>(el: Element, tag: string): G | null {
  const g = el.parentElement?.closest(tag) as G | null | undefined;
  return g && typeof g._memberState === 'function' ? g : null;
}

/** Re-renders the members (`tag`) whose group is `group`. */
export function refreshMembers(group: Element, groupTag: string, tag: string): void {
  for (const m of group.querySelectorAll(tag)) if (m.parentElement?.closest(groupTag) === group) (m as EuiElement).requestUpdate?.();
}

/**
 * A member's own class / style with the group's classNames.item / styles.item under them, like the
 * React groups.
 */
export function withItemLook<P extends HostProps>(p: P, group: ChoiceGroupHost | null): P {
  const state = group?._memberState();
  const itemClass = state?.classNames?.item;
  const itemStyle = state?.styles?.item;
  if (!itemClass && !itemStyle) return p;
  return {
    ...p,
    className: itemClass ? tw(itemClass, p.className) : p.className,
    style: itemStyle ? ({ ...itemStyle, ...p.style } as Record<string, string>) : p.style,
  };
}

/** True when two group values are the same (a number option equals its text). */
export const sameValue = (a: unknown, b: unknown): boolean => a !== undefined && a !== null && b !== undefined && b !== null && String(a) === String(b);

let descriptions = 0;

/**
 * The description under a checkbox / radio label (description and, while disabled, the reason). It is
 * aria-hidden so the label's name leaves it out; the input points at it with aria-describedby.
 */
export const choiceDescription = {
  /** A new, empty description element with its own id. */
  make(): HTMLSpanElement {
    const el = document.createElement('span');
    el.id = `eui-choice-desc-${++descriptions}`;
    el.setAttribute('aria-hidden', 'true');
    el.className = CHOICE_PARTS.description;
    return el;
  },
  /** Fills `el` with the lines that are set; true when there is any. */
  fill(el: HTMLElement, ...lines: (string | null | undefined)[]): boolean {
    const set = lines.filter((l): l is string => typeof l === 'string' && l !== '');
    const now = [...el.children].map((c) => c.textContent);
    if (now.length !== set.length || now.some((t, i) => t !== set[i])) {
      el.replaceChildren(
        ...set.map((t) => {
          const line = document.createElement('span');
          line.className = 'block';
          line.textContent = t;
          return line;
        })
      );
    }
    return set.length > 0;
  },
};
