import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Plus, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { tw } from '@klaveriuzent/essential-ui-core/cx.js';
import {
  TABS_PARTS,
  tabsAddClass,
  tabsExtraClass,
  tabsIndicatorClass,
  tabsInkStyle,
  tabsItemClass,
  tabsKeyTarget,
  tabsListClass,
  tabsMode,
  tabsNavClass,
  tabsNeighbour,
  tabsPanelsClass,
  tabsRootClass,
  tabsTabClass,
  tabsThumbClass,
} from '@klaveriuzent/essential-ui-core/recipes/tabs.js';
import { useControlled } from '../Form/context.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartClassNames, PartProps, PartStyles } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import type { TabPosition, TabsIndicator, TabsSize, TabsType } from '@klaveriuzent/essential-ui-core/recipes/tabs.js';

export type { TabPosition, TabsIndicator, TabsSize, TabsType };

/** Parts of a Tabs (classNames / styles keys; data-slot="tabs-<part>"). */
export type TabsPart = 'root' | 'nav' | 'list' | 'item' | 'tab' | 'indicator' | 'extra' | 'add' | 'remove' | 'panels' | 'panel';

/** Parts one tab may restyle through its own classNames / styles. */
export type TabItemPart = 'tab' | 'panel';

export interface TabItem {
  /** Unique key */
  key: string;
  /** Tab title */
  label?: ReactNode;
  /** Tab content */
  children?: ReactNode;
  /** Icon */
  icon?: ReactNode;
  /** Tab cannot be selected. @default false */
  disabled?: boolean;
  /** editable-card: show ×. @default true */
  closable?: boolean;
  /** Extra class for this tab button only */
  className?: string;
  /** Extra style for this tab button only */
  style?: CSSProperties;
  /** Class for this tab and its panel only */
  classNames?: PartClassNames<TabItemPart>;
  /** Style for this tab and its panel only */
  styles?: PartStyles<TabItemPart>;
}

/** Content at the start (left) and end (right) of the tab bar. */
export interface TabBarExtraSides {
  left?: ReactNode;
  right?: ReactNode;
}

export interface TabsProps<T extends TabItem = TabItem> extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'onChange'>, PartProps<TabsPart> {
  /** Tab list. @default [] */
  items?: T[];
  /** Active tab (controlled) */
  activeKey?: string;
  /** Active tab at first. @default first enabled tab */
  defaultActiveKey?: string;
  /** Called when the tab changes */
  onChange?: (key: string) => void;
  /** Tab style: pills (rounded background on the active tab), line (underline under the active tab), card, editable-card, segmented (tabs in one grey track, the active one raised). @default 'pills' */
  type?: TabsType;
  /** Size. @default 'middle' */
  size?: TabsSize;
  /** Tab bar position. @default 'top' */
  tabPosition?: TabPosition;
  /** Center the tabs. @default false */
  centered?: boolean;
  /** Content at the end of the bar, or { left, right } */
  tabBarExtraContent?: ReactNode | TabBarExtraSides;
  /** editable-card: + (targetKey undefined) or × clicked */
  onEdit?: (targetKey: string | undefined, action: 'add' | 'remove') => void;
  /** Hide the + button. @default false */
  hideAdd?: boolean;
  /** Unmount inactive panes (default: visited panes stay mounted). @default false */
  destroyOnHidden?: boolean;
  /** Older name of destroyOnHidden */
  destroyInactiveTabPane?: boolean;
  /** Content of a tab button in place of icon + label (the button itself, keyboard and accessibility stay) */
  tabRender?: { tabRender(item: T, state: { active: boolean; disabled: boolean }): ReactNode }['tabRender'];
  /** Active line (line type): false hides it; size shortens it (px, or a function of the full length), align puts it at the start, center or end of the tab. Pills / segmented: false turns off the sliding background (the active tab then simply gets its own) */
  indicator?: false | TabsIndicator;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Tabs'>;
}

const isSides = (v: ReactNode | TabBarExtraSides): v is TabBarExtraSides => !!v && typeof v === 'object' && ('left' in v || 'right' in v);

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Plus, X };

/**
 * Tabs.
 *
 * @param {{key, label, children, icon?, disabled?, closable?, className?, style?, classNames?, styles?}[]} items
 *        className / style: this tab's button; classNames / styles: { tab, panel } for this tab only
 * @param {string} activeKey                 controlled
 * @param {string} defaultActiveKey          first enabled tab by default
 * @param {(key) => void} onChange
 * @param {'pills'|'line'|'card'|'editable-card'|'segmented'} type   default pills.
 *        line = an underline bar under the active tab; pills = the active tab gets a soft rounded background, no bar line; segmented = the tabs sit in
 *        one grey track and the active one is a raised white button (good for status filters)
 * @param {'large'|'middle'|'small'} size
 * @param {'top'|'left'|'right'|'bottom'} tabPosition
 * @param {boolean} centered
 * @param {React.ReactNode|{left?, right?}} tabBarExtraContent
 * @param {(targetKey, action: 'add'|'remove') => void} onEdit   editable-card only
 * @param {boolean} hideAdd                  editable-card: hide the + button
 * @param {boolean} destroyOnHidden          unmount inactive panes (by default visited panes stay mounted)
 * @param {(item, { active, disabled }) => React.ReactNode} tabRender   content of a tab button in place of
 *                                           icon + label (the button itself, its keys and a11y stay)
 * @param {false|{ size?, align? }} indicator   line type: false hides the ink bar; size (px, or
 *                                           (fullSize) => px) and align ('start'|'center'|'end') shorten it;
 *                                           pills / segmented: false turns off the sliding background
 * @param {string} className / style         on the outer element; id, aria-*, data-* too
 * @param {object} classNames / styles       class / style per part: root, nav (the whole tab bar), list
 *                                           (role="tablist"), item (the box around one tab and its ×),
 *                                           tab (the tab button), indicator (ink bar, or the sliding background of pills / segmented), extra, add, remove,
 *                                           panels (holder of the panels), panel. Parts carry
 *                                           data-slot="tabs-<part>"; the active tab and its box also carry
 *                                           data-active, so `aria-selected:` / `data-active:` classes style it.
 * Defaults for every Tabs can come from <ConfigProvider components={{ Tabs: {...} }}>.
 */
const DEFAULT_LOCALE: ComponentLocale<'Tabs'> = { close: (label) => `Close ${label}`, tab: 'tab', add: 'Add tab' };

export default function Tabs<T extends TabItem = TabItem>(props: TabsProps<T>) {
  const {
  locale: localeProp,
  items = [],
  activeKey: activeKeyProp,
  defaultActiveKey,
  onChange,
  type = 'pills',
  size = 'middle',
  tabPosition = 'top',
  centered = false,
  tabBarExtraContent,
  onEdit,
  hideAdd = false,
  destroyOnHidden,
  destroyInactiveTabPane,
  tabRender,
  indicator,
  className,
  style,
  classNames,
  styles,
  ...rest // id, aria-*, data-* reach the outer element
  } = useComponentProps('Tabs', props);
  const slot = slots('tabs', { className, style, classNames, styles });
  const { Plus, X } = useIcons(ICONS);
  const locale = useComponentLocale('Tabs', DEFAULT_LOCALE, localeProp);
  const firstKey = items.find((i) => !i.disabled)?.key;
  const [current, setCurrent] = useControlled(activeKeyProp, defaultActiveKey ?? firstKey);
  const activeKey = items.some((i) => i.key === current) ? current : firstKey;
  const [visited, setVisited] = useState(() => new Set([activeKey]));
  const tabRefs = useRef<Partial<Record<string, HTMLButtonElement | null>>>({});
  const listRef = useRef<HTMLDivElement>(null);
  const [ink, setInk] = useState<{ top?: number; height?: number; left?: number; width?: number } | null>(null);
  const uid = useId(); // tab / panel ids unique per Tabs, so two Tabs with keys '1', '2' do not clash
  const tabId = (key: string) => `${uid}-tab-${key}`;
  const panelId = (key: string) => `${uid}-panel-${key}`;

  const { vertical, noInk, thumb } = tabsMode(type, tabPosition);
  // line: the ink bar slides; pills / segmented: a background (thumb) slides; card: nothing to measure
  const slides = (!noInk || thumb) && indicator !== false;
  const destroy = destroyOnHidden ?? destroyInactiveTabPane;

  if (!visited.has(activeKey)) setVisited(new Set([...visited, activeKey]));

  const select = (key: string) => {
    if (key === activeKey) return;
    setCurrent(key);
    onChange?.(key);
  };

  // Slide the ink bar (line) or the thumb (pills / segmented) to the active tab.
  useLayoutEffect(() => {
    const el = tabRefs.current[String(activeKey)];
    if (!el) return;
    if (!slides) {
      setInk(null);
      return;
    }
    measureInk();
    // Bring the active tab into view inside the tab strip only. scrollIntoView would also scroll
    // the page, making it jump to a Tabs further down when it mounts.
    const list = listRef.current;
    if (list) {
      const a = el.getBoundingClientRect();
      const b = list.getBoundingClientRect();
      if (vertical) {
        if (a.top < b.top) list.scrollTop -= b.top - a.top;
        else if (a.bottom > b.bottom) list.scrollTop += a.bottom - b.bottom;
      } else if (a.left < b.left) list.scrollLeft -= b.left - a.left;
      else if (a.right > b.right) list.scrollLeft += a.right - b.right;
    }
  }, [activeKey, vertical, slides, thumb, items.length, size]); // eslint-disable-line react-hooks/exhaustive-deps -- measureInk reads the same values

  function measureInk() {
    const el = tabRefs.current[String(activeKey)];
    const list = listRef.current;
    if (!el || !list || !slides) return;
    // Measured against the tab list (the ink bar's positioning parent), not offsetLeft/offsetTop:
    // each tab button sits in its own `relative` wrapper, so its offsets would always be ~0.
    const a = el.getBoundingClientRect();
    const b = list.getBoundingClientRect();
    const left = a.left - b.left + list.scrollLeft;
    const top = a.top - b.top + list.scrollTop;
    // the thumb covers the whole tab; the ink bar only needs the length along the bar
    const box = thumb
      ? { left, top, width: el.offsetWidth, height: el.offsetHeight }
      : vertical
        ? { top, height: el.offsetHeight }
        : { left, width: el.offsetWidth };
    setInk((prev) => (prev && Object.entries(box).every(([k, v]) => prev[k as keyof typeof prev] === v) && Object.keys(prev).length === Object.keys(box).length ? prev : box));
  }

  // The ink bar follows size changes too: a renamed label (language switch), a centered strip whose
  // width changes, or a Tabs that was mounted hidden (0 size) and became visible.
  useEffect(() => {
    const el = tabRefs.current[String(activeKey)];
    if (!el || !slides || !listRef.current) return undefined;
    const ro = new ResizeObserver(() => measureInk());
    ro.observe(listRef.current);
    ro.observe(el);
    return () => ro.disconnect();
  }, [activeKey, vertical, slides, thumb]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Closing the active tab moves to its neighbour (next, else previous) and reports it. */
  const remove = (key: string) => {
    if (key === activeKey) {
      const neighbour = tabsNeighbour(items, key);
      if (neighbour) select(neighbour.key);
    }
    onEdit?.(key, 'remove');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const target = tabsKeyTarget(items, activeKey, e.key);
    if (!target) return;
    e.preventDefault();
    select(target.key);
    tabRefs.current[target.key]?.focus();
  };

  const extra: TabBarExtraSides = isSides(tabBarExtraContent)
    ? tabBarExtraContent
    : { right: tabBarExtraContent };

  // indicator { size, align }: a shorter ink bar, placed at the start / center / end of the tab
  const inkStyle = thumb ? ink : tabsInkStyle(ink, indicator, vertical);
  const thumbReady = thumb && slides && !!ink;

  const tabBar = (
    <div {...slot('nav', tabsNavClass({ type, tabPosition }))}>
      {extra.left && <div {...slot('extra', tabsExtraClass('left', vertical))}>{extra.left}</div>}
      <div
        ref={listRef}
        role="tablist"
        aria-orientation={vertical ? 'vertical' : 'horizontal'}
        onKeyDown={onKeyDown}
        {...slot('list', tabsListClass({ type, tabPosition, centered }))}
      >
        {items.map((item) => {
          const active = item.key === activeKey;
          const closable = type === 'editable-card' && item.closable !== false;
          return (
            <div
              key={item.key}
              data-active={active || undefined}
              {...slot('item', tabsItemClass({ type, tabPosition, active }))}
            >
              <button
                ref={(el) => {
                  tabRefs.current[item.key] = el;
                }}
                type="button"
                role="tab"
                id={tabId(item.key)}
                aria-selected={active}
                // only point at a panel that is in the DOM (unvisited / destroyed panes are not rendered)
                aria-controls={active || (!destroy && visited.has(item.key)) ? panelId(item.key) : undefined}
                data-active={active || undefined}
                tabIndex={active ? 0 : -1}
                disabled={item.disabled}
                onClick={() => select(item.key)}
                data-slot="tabs-tab"
                className={tw(slot.cls('tab', tabsTabClass({ type, size, active, closable, thumbReady })), item.classNames?.tab, item.className)}
                style={tabStyle(slot.sty('tab'), item.styles?.tab, item.style)}
              >
                {tabRender ? (
                  tabRender(item, { active, disabled: !!item.disabled })
                ) : (
                  <>
                    {item.icon}
                    {item.label}
                  </>
                )}
              </button>
              {closable && (
                <button
                  type="button"
                  aria-label={locale.close(typeof item.label === 'string' ? item.label : locale.tab)}
                  onClick={() => remove(item.key)}
                  {...slot('remove', TABS_PARTS.remove)}
                >
                  <X className={TABS_PARTS.removeIcon} />
                </button>
              )}
            </div>
          );
        })}
        {slides && inkStyle && (
          <span
            aria-hidden="true"
            {...slot('indicator', thumb ? tabsThumbClass(type) : tabsIndicatorClass(tabPosition), inkStyle)}
          />
        )}
      </div>
      {type === 'editable-card' && !hideAdd && (
        <button
          type="button"
          aria-label={locale.add}
          onClick={() => onEdit?.(undefined, 'add')}
          {...slot('add', tabsAddClass(vertical))}
        >
          <Plus className={TABS_PARTS.addIcon} />
        </button>
      )}
      {extra.right && <div {...slot('extra', tabsExtraClass('right', vertical))}>{extra.right}</div>}
    </div>
  );

  const panels = (
    <div {...slot('panels', tabsPanelsClass(tabPosition))}>
      {items.map((item) => {
        const active = item.key === activeKey;
        if (!active && (destroy || !visited.has(item.key))) return null;
        return (
          <div
            key={item.key}
            role="tabpanel"
            id={panelId(item.key)}
            aria-labelledby={tabId(item.key)}
            hidden={!active}
            tabIndex={0}
            data-slot="tabs-panel"
            className={tw(slot.cls('panel', TABS_PARTS.panel), item.classNames?.panel)}
            style={tabStyle(slot.sty('panel'), item.styles?.panel)}
          >
            {item.children}
          </div>
        );
      })}
    </div>
  );

  return (
    <div {...rest} {...slot('root', tabsRootClass(vertical))}>
      {tabPosition === 'bottom' || tabPosition === 'right' ? (
        <>
          {panels}
          {tabBar}
        </>
      ) : (
        <>
          {tabBar}
          {panels}
        </>
      )}
    </div>
  );
}

/** Joins style layers, or undefined when there is none. */
function tabStyle(...layers: (CSSProperties | undefined)[]): CSSProperties | undefined {
  const set = layers.filter(Boolean);
  return set.length ? Object.assign({}, ...set) : undefined;
}
