import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Plus, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import {
  TABS_PARTS,
  tabsAddClass,
  tabsClosable,
  tabsExtraClass,
  tabsFadeClass,
  tabsIndicatorClass,
  tabsInkStyle,
  tabsItemClass,
  tabsKeyTarget,
  tabsListClass,
  tabsMode,
  tabsNavClass,
  tabsNeighbour,
  tabsOverflow,
  tabsOverflowSame,
  tabsPanelsClass,
  tabsRootClass,
  tabsScrollBy,
  tabsScrollClass,
  tabsScrollIntoList,
  tabsStatusClass,
  tabsTabClass,
  tabsThumbClass,
} from '@klaveriuzent/essential-ui-core/recipes/tabs.js';
import { useControlled } from '../Form/context.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartClassNames, PartProps, PartStyles } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import type { TabPosition, TabsIndicator, TabsOverflow, TabsSize, TabStatus, TabsType } from '@klaveriuzent/essential-ui-core/recipes/tabs.js';

export type { TabPosition, TabsIndicator, TabsSize, TabStatus, TabsType };

/** Parts of a Tabs (classNames / styles keys; data-slot="tabs-<part>"). */
export type TabsPart = 'root' | 'nav' | 'list' | 'item' | 'tab' | 'indicator' | 'extra' | 'add' | 'remove' | 'scroll' | 'status' | 'panels' | 'panel';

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
  /** Tab cannot be selected (it stays visible to screen readers and shows disabledReason). @default false */
  disabled?: boolean;
  /** Why the tab is disabled: shown on hover and read by screen readers */
  disabledReason?: string;
  /** Mark for the panel's content: 'error' (red dot) or 'dirty' (unsaved changes, amber dot); screen readers hear it too */
  status?: TabStatus;
  /** Plain text of the label, for the × name ("Close <labelText>") when label is not a string */
  labelText?: string;
  /** editable-card: show × (the Delete key closes the focused tab too). @default true */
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
  /** editable-card: + (targetKey undefined), × clicked or Delete pressed on a tab. Return false on 'remove' to keep the tab (the active tab then stays) */
  onEdit?: (targetKey: string | undefined, action: 'add' | 'remove') => void | boolean;
  /** Hide the + button. @default false */
  hideAdd?: boolean;
  /** Unmount inactive panes (default: visited panes stay mounted). What was typed in an unmounted pane is lost unless kept in your own state. @default false */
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
const ICONS = { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Plus, X };
const NO_OVERFLOW: TabsOverflow = { start: false, end: false };

/**
 * Tabs.
 *
 * @param {{key, label, children, icon?, disabled?, disabledReason?, status?, labelText?, closable?, className?, style?, classNames?, styles?}[]} items
 *        className / style: this tab's button; classNames / styles: { tab, panel } for this tab only;
 *        disabledReason: why a disabled tab is off (hover text + screen readers); status 'error' | 'dirty':
 *        a dot on the tab for errors / unsaved changes in its panel; labelText: plain text of a non-string label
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
 * @param {(targetKey, action: 'add'|'remove') => void|false} onEdit   editable-card only: + , × or Delete on a
 *                                           tab; return false on remove to keep the tab. Focus then moves to the
 *                                           active tab (or the + button when no tab is left)
 * @param {boolean} hideAdd                  editable-card: hide the + button
 * @param {boolean} destroyOnHidden          unmount inactive panes (by default visited panes stay mounted); what was
 *                                           typed in them is lost unless the app keeps it in its own state
 * @param {(item, { active, disabled }) => React.ReactNode} tabRender   content of a tab button in place of
 *                                           icon + label (the button itself, its keys and a11y stay)
 * @param {false|{ size?, align? }} indicator   line type: false hides the ink bar; size (px, or
 *                                           (fullSize) => px) and align ('start'|'center'|'end') shorten it;
 *                                           pills / segmented: false turns off the sliding background
 * @param {string} className / style         on the outer element; id, aria-*, data-* too
 * @param {object} classNames / styles       class / style per part: root, nav (the whole tab bar), list
 *                                           (role="tablist"), item (the box around one tab and its ×),
 *                                           tab (the tab button), indicator (ink bar, or the sliding background of pills / segmented), extra, add, remove,
 *                                           scroll (the arrows shown when the tabs do not fit), status (the dot of a tab with a status),
 *                                           panels (holder of the panels), panel. Parts carry
 *                                           data-slot="tabs-<part>"; the active tab and its box also carry
 *                                           data-active, so `aria-selected:` / `data-active:` classes style it.
 * Defaults for every Tabs can come from <ConfigProvider components={{ Tabs: {...} }}>.
 */
const DEFAULT_LOCALE: ComponentLocale<'Tabs'> = {
  close: (label) => `Close ${label}`,
  tab: 'tab',
  add: 'Add tab',
  scrollBack: 'Show earlier tabs',
  scrollForward: 'Show more tabs',
  error: 'Has errors',
  dirty: 'Unsaved changes',
};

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
  const icons = useIcons(ICONS);
  const { Plus, X } = icons;
  const locale = useComponentLocale('Tabs', DEFAULT_LOCALE, localeProp);
  const firstKey = items.find((i) => !i.disabled)?.key;
  const [current, setCurrent] = useControlled(activeKeyProp, defaultActiveKey ?? firstKey);
  const activeKey = items.some((i) => i.key === current) ? current : firstKey;
  const [visited, setVisited] = useState(() => new Set([activeKey]));
  const tabRefs = useRef<Partial<Record<string, HTMLButtonElement | null>>>({});
  const listRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  /** key of the tab just closed: focus goes to the active tab once it has left items */
  const closedRef = useRef<string | null>(null);
  const [overflow, setOverflow] = useState<TabsOverflow>(NO_OVERFLOW);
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
    if (key === activeKey || items.find((i) => i.key === key)?.disabled) return;
    setCurrent(key);
    onChange?.(key);
  };

  // Slide the ink bar (line) or the thumb (pills / segmented) to the active tab.
  useLayoutEffect(() => {
    const el = tabRefs.current[String(activeKey)];
    if (!el) return;
    // Bring the active tab into view inside the tab strip only, for every type. scrollIntoView would
    // also scroll the page, making it jump to a Tabs further down when it mounts.
    tabsScrollIntoList(listRef.current, el, vertical);
    if (!slides) {
      setInk(null);
      return;
    }
    measureInk();
  }, [activeKey, vertical, slides, thumb, items.length, size, type]); // eslint-disable-line react-hooks/exhaustive-deps -- measureInk reads the same values

  // Which ends of the strip have tabs out of view (scroll arrows and edge fade). Checked after every
  // render (cheap; the state only changes when the answer does), on scroll and when the strip resizes.
  const checkOverflow = () => {
    const next = tabsOverflow(listRef.current, vertical);
    setOverflow((prev) => (tabsOverflowSame(prev, next) ? prev : next));
  };
  useLayoutEffect(checkOverflow);
  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => checkOverflow());
    ro.observe(list);
    return () => ro.disconnect();
  }, [vertical]); // eslint-disable-line react-hooks/exhaustive-deps

  // After a tab was closed (× or Delete) and has left items, focus the active tab, or the + button when
  // no tab is left, so focus does not fall to the page. Not when the user has put focus elsewhere.
  useLayoutEffect(() => {
    const closed = closedRef.current;
    if (closed === null || items.some((i) => i.key === closed)) return;
    closedRef.current = null;
    const doc = rootRef.current?.ownerDocument;
    const focused = doc?.activeElement;
    if (focused && focused !== doc.body && !rootRef.current?.contains(focused)) return;
    (tabRefs.current[String(activeKey)] ?? addRef.current)?.focus();
  });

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

  /**
   * Reports the close first: onEdit returning false keeps the tab. Otherwise closing the active tab
   * moves to its neighbour (next, else previous) and reports it.
   */
  const remove = (key: string) => {
    const neighbour = key === activeKey ? tabsNeighbour(items, key) : undefined;
    if (onEdit?.(key, 'remove') === false) return;
    closedRef.current = key;
    if (neighbour) select(neighbour.key);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Delete') {
      // Delete closes the focused tab when it can be closed
      const key = Object.keys(tabRefs.current).find((k) => tabRefs.current[k] === e.target);
      const item = key === undefined ? undefined : items.find((i) => i.key === key);
      if (item && tabsClosable(type, item)) {
        e.preventDefault();
        remove(item.key);
      }
      return;
    }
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
  const textOf = (item: T) => item.labelText ?? (typeof item.label === 'string' || typeof item.label === 'number' ? String(item.label) : locale.tab);
  const showScroll = overflow.start || overflow.end;
  const scrollButton = (dir: -1 | 1) => {
    const Icon = dir < 0 ? (vertical ? icons.ChevronUp : icons.ChevronLeft) : vertical ? icons.ChevronDown : icons.ChevronRight;
    return (
      <button
        type="button"
        tabIndex={-1} // for the pointer: the arrow keys already reach every tab
        aria-label={dir < 0 ? locale.scrollBack : locale.scrollForward}
        disabled={dir < 0 ? !overflow.start : !overflow.end}
        onClick={() => tabsScrollBy(listRef.current, dir, vertical)}
        {...slot('scroll', tabsScrollClass(vertical))}
      >
        <Icon className={TABS_PARTS.scrollIcon} />
      </button>
    );
  };

  const tabBar = (
    <div {...slot('nav', tabsNavClass({ type, tabPosition }))}>
      {extra.left && <div {...slot('extra', tabsExtraClass('left', vertical))}>{extra.left}</div>}
      {showScroll && scrollButton(-1)}
      <div
        ref={listRef}
        role="tablist"
        aria-orientation={vertical ? 'vertical' : 'horizontal'}
        onKeyDown={onKeyDown}
        onScroll={checkOverflow}
        {...slot('list', cx(tabsListClass({ type, tabPosition, centered }), tabsFadeClass(overflow, vertical)))}
      >
        {items.map((item) => {
          const active = item.key === activeKey;
          const closable = tabsClosable(type, item);
          const disabled = !!item.disabled;
          const reason = disabled && item.disabledReason ? item.disabledReason : undefined;
          const note = [item.status ? locale[item.status] : '', reason ?? ''].filter(Boolean).join('. ');
          const noteId = `${uid}-note-${item.key}`;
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
                // aria-disabled, not disabled: the tab stays readable and its reason shows on hover
                aria-disabled={disabled || undefined}
                aria-describedby={note ? noteId : undefined}
                aria-keyshortcuts={closable ? 'Delete' : undefined}
                title={reason}
                onClick={() => select(item.key)}
                data-slot="tabs-tab"
                className={tw(slot.cls('tab', tabsTabClass({ type, size, active, closable, thumbReady })), item.classNames?.tab, item.className)}
                style={tabStyle(slot.sty('tab'), item.styles?.tab, item.style)}
              >
                {tabRender ? (
                  tabRender(item, { active, disabled })
                ) : (
                  <>
                    {item.icon}
                    {item.label}
                  </>
                )}
                {item.status && <span aria-hidden="true" {...slot('status', tabsStatusClass(item.status))} />}
              </button>
              {note && (
                <span id={noteId} hidden>
                  {note}
                </span>
              )}
              {closable && (
                <button
                  type="button"
                  tabIndex={-1} // one Tab stop for the tab list: Delete closes the focused tab
                  aria-label={locale.close(textOf(item))}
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
      {showScroll && scrollButton(1)}
      {type === 'editable-card' && !hideAdd && (
        <button
          ref={addRef}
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
    <div {...rest} ref={rootRef} {...slot('root', tabsRootClass(vertical))}>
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
