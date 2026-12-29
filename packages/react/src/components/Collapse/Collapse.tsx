import { createElement, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ChevronRight } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useControlled } from '../Form/context.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import { mergeProps, slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartClassNames, PartProps, PartStyles } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, HTMLAttributes, Key, ReactNode } from 'react';

/** Parts of a Collapse (classNames / styles keys; data-slot="collapse-<part>"). */
export type CollapsePart = 'root' | 'item' | 'header' | 'icon' | 'label' | 'extra' | 'panel' | 'content';

/** Parts one panel may restyle through its own classNames / styles. */
export type CollapseItemPart = Exclude<CollapsePart, 'root'>;

/** Which part toggles a panel; 'disabled' = locked. */
export type CollapsibleType = 'header' | 'icon' | 'disabled';

/** Mark of a panel whose content needs attention: 'error' (has errors) or 'dirty' (unsaved changes). */
export type CollapseStatus = 'error' | 'dirty';

/**
 * Event that opens the closed panel(s) around its target. Dispatch it (bubbling) on an element inside a
 * panel before moving focus there, e.g. a form field with an error:
 *   field.dispatchEvent(new Event(COLLAPSE_REVEAL_EVENT, { bubbles: true })); field.focus();
 */
export const COLLAPSE_REVEAL_EVENT = 'eui:reveal';

export interface CollapseItem {
  /** Unique key (defaults to the position) */
  key?: Key;
  /** Panel title */
  label?: ReactNode;
  /** Panel content */
  children?: ReactNode;
  /** Content right of the title (does not toggle) */
  extra?: ReactNode;
  /** Show the arrow. @default true */
  showArrow?: boolean;
  /** Same as on Collapse, for this panel only */
  collapsible?: CollapsibleType;
  /** Why the panel is locked (collapsible 'disabled'); shown as text in the title and read by screen readers */
  disabledReason?: ReactNode;
  /** Mark in the title for content that needs attention, also when the panel is closed */
  status?: CollapseStatus;
  /** Render content even if never opened. @default false */
  forceRender?: boolean;
  /** Extra class for this panel box */
  className?: string;
  /** Extra style for this panel box */
  style?: CSSProperties;
  /** Class per part for this panel only (over the Collapse ones) */
  classNames?: PartClassNames<CollapseItemPart>;
  /** Style per part for this panel only (over the Collapse ones) */
  styles?: PartStyles<CollapseItemPart>;
}

export interface CollapseProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'onChange'>, PartProps<CollapsePart> {
  /** Panels. @default [] */
  items?: CollapseItem[];
  /** Only one panel open. @default false */
  accordion?: boolean;
  /** Open panels (controlled) */
  activeKey?: Key | Key[];
  /** Open panels at first */
  defaultActiveKey?: Key | Key[];
  /** Array of open keys; a single key (or undefined) in accordion mode */
  onChange?: { onChange(keys: string[] | string | undefined): void }['onChange'];
  /** Outer border (joined look); false also picks joined. @default true */
  bordered?: boolean;
  /** No background or borders. @default false */
  ghost?: boolean;
  /** separated: every panel is its own card with a gap; joined: all panels in one box with lines between. @default 'separated' */
  variant?: 'separated' | 'joined';
  /** Density. @default 'middle' */
  size?: 'large' | 'middle' | 'small';
  /** Arrow position. @default 'start' */
  expandIconPosition?: 'start' | 'end';
  /** Custom arrow */
  expandIcon?: (panel: { isActive: boolean }) => ReactNode;
  /** Which part toggles; 'disabled' = locked. @default 'header' */
  collapsible?: CollapsibleType;
  /** Unmount closed panels. Typed values in a closed panel are lost; keep form fields out of it. @default false */
  destroyOnHidden?: boolean;
  /** Heading level around each title (use 4 for a Collapse inside a panel of a level-3 Collapse). @default 3 */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Texts: expand, collapse (screen reader names of the arrow with collapsible="icon"), error, dirty */
  locale?: ComponentLocaleProp<'Collapse'>;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronRight };

const SIZES: Record<string, { header: string; body: string }> = {
  small: { header: 'px-3 py-1.5 text-sm', body: 'px-3 py-2 text-sm' },
  middle: { header: 'px-4 py-3', body: 'px-4 py-4' },
  large: { header: 'px-6 py-4 text-base', body: 'px-6 py-5' },
};

const DEFAULT_LOCALE: ComponentLocale<'Collapse'> = {
  expand: 'Expand',
  collapse: 'Collapse',
  error: 'Has errors',
  dirty: 'Unsaved changes',
};

// a closed panel stays visible this long for the close animation (duration-200)
const CLOSE_MS = 200;

const toKeys = (v: Key | Key[] | null | undefined): string[] => (v === undefined || v === null ? [] : ([] as Key[]).concat(v).map(String));

/**
 * Expandable panels. Set `accordion` so only one panel is open at a time.
 *
 * @param {{key, label, children, extra?, showArrow?, collapsible?, forceRender?, className?, style?, classNames?, styles?}[]} items
 *        an item's className / style go on its panel; its classNames / styles go over the Collapse ones
 * @param {string|string[]} activeKey / defaultActiveKey   open panel(s)
 * @param {(keys: string[] | string) => void} onChange     array, or a single key (or undefined) in accordion mode
 * @param {boolean} accordion                only one panel open at a time
 * @param {boolean} bordered                 outer border (joined look); false also picks the joined look
 * @param {boolean} ghost                    no background or border
 * @param {'separated'|'joined'} variant     separated (default): every panel is its own card with a gap
 *                                           between them, the open one gets a soft primary outline; joined = all
 *                                           panels in one box with lines between them
 * @param {'large'|'middle'|'small'} size
 * @param {'start'|'end'} expandIconPosition
 * @param {({isActive}) => ReactNode} expandIcon
 * @param {'header'|'icon'|'disabled'} collapsible   which part toggles the panel
 * @param {boolean} destroyOnHidden          unmount closed panels (by default opened panels stay mounted);
 *                                           typed values in a closed panel are lost
 * @param {1-6} headingLevel                 heading level around each title (default 3)
 * Item disabledReason: why a locked panel is locked (shown in the title); item status 'error' | 'dirty' marks
 * the title. Closed panels can be found with the browser's find (hidden="until-found") and open on a match;
 * COLLAPSE_REVEAL_EVENT dispatched inside a panel opens it too.
 * @param {object} classNames / styles       class / style per part: root, item, header, icon, label, extra, panel,
 *                                           content (parts carry data-slot="collapse-<part>")
 * Defaults can come from <ConfigProvider components={{ Collapse: {...} }}>.
 */
export default function Collapse(props: CollapseProps) {
  const {
  items = [],
  activeKey,
  defaultActiveKey,
  onChange,
  accordion = false,
  bordered = true,
  ghost = false,
  variant: variantProp,
  size = 'middle',
  expandIconPosition = 'start',
  expandIcon,
  collapsible,
  destroyOnHidden = false,
  headingLevel = 3,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  ...rest
  } = useComponentProps('Collapse', props);
  const slot = slots('collapse', { className, style, classNames, styles });
  // an item with its own classNames / styles gets its own part helper
  const slotFor = (item: CollapseItem) =>
    item.classNames || item.styles ? slots<CollapsePart>('collapse', mergeProps({ classNames, styles }, { classNames: item.classNames, styles: item.styles })) : slot;
  const { ChevronRight } = useIcons(ICONS);
  const locale = useComponentLocale('Collapse', DEFAULT_LOCALE, localeProp);
  const [raw, setRaw] = useControlled(activeKey === undefined ? undefined : toKeys(activeKey), toKeys(defaultActiveKey));
  const open = accordion ? raw.slice(0, 1) : raw;
  const [visited, setVisited] = useState(() => new Set(open));
  const baseId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const s = SIZES[size] ?? SIZES.middle;
  const variant = variantProp ?? (bordered === false ? 'joined' : 'separated');
  const separated = variant === 'separated' && !ghost;
  const level = Math.min(6, Math.max(1, Math.round(Number(headingLevel) || 3)));

  if (open.some((k) => !visited.has(k))) setVisited(new Set([...visited, ...open]));

  // A panel that just closed stays visible (and mounted with destroyOnHidden) for the close animation.
  const [prevOpen, setPrevOpen] = useState(open);
  const [closing, setClosing] = useState<string[]>([]);
  if (prevOpen.join(',') !== open.join(',')) {
    const gone = prevOpen.filter((k) => !open.includes(k));
    setPrevOpen(open);
    if (gone.length) setClosing((c) => [...c, ...gone]);
  }
  useEffect(() => {
    if (!closing.length) return undefined;
    const t = setTimeout(() => setClosing([]), CLOSE_MS);
    return () => clearTimeout(t);
  }, [closing]);

  // React writes `hidden` as a boolean; a closed panel gets hidden="until-found" so the browser's find reaches it
  useLayoutEffect(() => {
    rootRef.current?.querySelectorAll<HTMLElement>(':scope > * > [data-collapse-settled]').forEach((el) => el.setAttribute('hidden', 'until-found'));
  });

  // A panel closed from outside (activeKey) while it holds the focus: focus moves to its title, not to <body>.
  // The panel is still in the page here; it only just became inert.
  const openKeys = open.join(',');
  useLayoutEffect(() => {
    const active = document.activeElement;
    if (!active || !rootRef.current?.contains(active)) return;
    const prefix = `${baseId}-p-`;
    for (let el = active.closest<HTMLElement>('[data-collapse-panel]'); el; el = el.parentElement?.closest<HTMLElement>('[data-collapse-panel]') ?? null) {
      const key = el.dataset.collapsePanel ?? '';
      if (el.id.startsWith(prefix) && !open.includes(key)) document.getElementById(`${baseId}-h-${key}`)?.focus();
    }
  }, [openKeys, baseId]); // eslint-disable-line react-hooks/exhaustive-deps

  const setOpen = (next: string[]) => {
    setRaw(next);
    onChange?.(accordion ? next[0] : next);
  };
  const toggle = (key: string) => {
    const isOpen = open.includes(key);
    setOpen(accordion ? (isOpen ? [] : [key]) : isOpen ? open.filter((k) => k !== key) : [...open, key]);
  };

  // find-in-page (beforematch) or COLLAPSE_REVEAL_EVENT inside a closed panel opens it
  const latest = useRef({ open, accordion, setOpen });
  useLayoutEffect(() => {
    latest.current = { open, accordion, setOpen };
  });
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const prefix = `${baseId}-p-`;
    const reveal = (e: Event) => {
      const { open: cur, accordion: one, setOpen: set } = latest.current;
      const keys: string[] = [];
      for (let el = (e.target as Element | null)?.closest?.('[data-collapse-panel]'); el; el = el.parentElement?.closest('[data-collapse-panel]')) {
        if (!el.id.startsWith(prefix)) continue;
        const key = (el as HTMLElement).dataset.collapsePanel ?? '';
        if (cur.includes(key)) continue;
        keys.push(key);
        // usable at once (the caller may focus a field right after the event); React catches up on the next render
        el.removeAttribute('hidden');
        el.querySelector(':scope > [inert]')?.removeAttribute('inert');
      }
      if (!keys.length) return;
      set(one ? [keys[0]] : [...cur, ...keys]);
      // a controlled Collapse may keep the panel closed: hide it again then
      setTimeout(() => root.querySelectorAll<HTMLElement>(':scope > * > [data-collapse-settled]:not([hidden])').forEach((el) => el.setAttribute('hidden', 'until-found')), 0);
    };
    root.addEventListener('beforematch', reveal);
    root.addEventListener(COLLAPSE_REVEAL_EVENT, reveal);
    return () => {
      root.removeEventListener('beforematch', reveal);
      root.removeEventListener(COLLAPSE_REVEAL_EVENT, reveal);
    };
  }, [baseId]);

  return (
    <div
      {...rest}
      ref={rootRef}
      {...slot(
        'root',
        cx(
          'text-ink dark:text-ink-dark',
          separated
            ? 'flex flex-col gap-2'
            : cx('overflow-hidden', ghost ? '' : bordered ? 'rounded-lg border border-line bg-page dark:border-line-dark dark:bg-page-dark' : 'bg-page dark:bg-page-dark')
        )
      )}
    >
      {items.map((item, i) => {
        const key = String(item.key ?? i);
        const isOpen = open.includes(key);
        const mode = item.collapsible ?? collapsible;
        const disabled = mode === 'disabled';
        const iconMode = mode === 'icon';
        const headerId = `${baseId}-h-${key}`;
        const labelId = `${baseId}-l-${key}`;
        const actionId = `${baseId}-a-${key}`;
        const reasonId = `${baseId}-r-${key}`;
        const panelId = `${baseId}-p-${key}`;
        const part = slotFor(item);
        const reason = disabled && item.disabledReason != null && item.disabledReason !== false && item.disabledReason !== '' ? item.disabledReason : null;
        const keep = isOpen || closing.includes(key) || (!destroyOnHidden && (visited.has(key) || item.forceRender));
        const settled = keep && !isOpen && !closing.includes(key);
        const arrow =
          item.showArrow === false ? null : (
            <span {...part('icon', 'flex shrink-0 items-center text-ink/65 dark:text-ink-dark/65')} aria-hidden={iconMode ? undefined : true}>
              {expandIcon ? expandIcon({ isActive: isOpen }) : <ChevronRight className={cx('size-4 transition-transform duration-200', isOpen && 'rotate-90')} />}
            </span>
          );
        // the real button: the whole title (header mode / locked) or only the arrow (icon mode)
        const buttonProps = {
          type: 'button' as const,
          id: headerId,
          'data-collapse-toggle': '',
          'aria-expanded': disabled ? undefined : isOpen,
          'aria-controls': disabled ? undefined : panelId,
          // aria-disabled, not disabled: the title stays focusable so its reason is heard
          'aria-disabled': disabled || undefined,
          'aria-describedby': reason ? reasonId : undefined,
        };
        const iconButton =
          iconMode && arrow ? (
            <button
              {...buttonProps}
              aria-labelledby={`${actionId} ${labelId}`}
              onClick={() => toggle(key)}
              // 24 px target at least; the ring is the full primary color (3:1)
              className="-m-1 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span id={actionId} className="sr-only">
                {isOpen ? locale.collapse : locale.expand}
              </span>
              {arrow}
            </button>
          ) : null;
        const startArrow = expandIconPosition !== 'end' && (iconMode ? iconButton : arrow);
        const endArrow = expandIconPosition === 'end' && (iconMode ? iconButton : arrow);
        const titleText = (
          <>
            <span id={labelId} {...part('label', 'min-w-0 flex-1')}>
              {item.label}
            </span>
            {item.status && (
              <span data-collapse-status={item.status} className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-ink/75 dark:text-ink-dark/75">
                <span aria-hidden="true" className={cx('size-1.5 rounded-full', item.status === 'error' ? 'bg-danger' : 'bg-warning')} />
                {locale[item.status]}
              </span>
            )}
          </>
        );
        const itemProps = part(
          'item',
          cx(
            separated
              ? cx(
                  'overflow-hidden rounded-lg border bg-surface transition-[border-color,box-shadow] dark:bg-surface-dark',
                  isOpen ? 'border-primary/40 shadow-sm dark:border-primary/50' : 'border-line dark:border-line-dark'
                )
              : !ghost && i > 0 && 'border-t border-line dark:border-line-dark',
            item.className
          )
        );
        if (item.style) itemProps.style = { ...itemProps.style, ...item.style };

        return (
          <div key={key} data-open={isOpen || undefined} {...itemProps}>
            {/* title row: heading (with the button) · reason · extra — extra is a sibling, never inside the button */}
            <div
              // a click anywhere on the row toggles (header mode); keyboard and screen readers use the button
              onClick={mode === 'header' || mode === undefined ? () => toggle(key) : undefined}
              {...part(
                'header',
                cx(
                  'flex flex-wrap items-center gap-x-3 gap-y-1',
                  s.header,
                  disabled ? 'cursor-not-allowed' : iconMode ? '' : 'cursor-pointer select-none',
                  !iconMode && 'has-[[data-collapse-toggle]:focus-visible]:ring-2 has-[[data-collapse-toggle]:focus-visible]:ring-primary has-[[data-collapse-toggle]:focus-visible]:ring-inset'
                )
              )}
            >
              {createElement(
                `h${level}`,
                { className: cx('m-0 flex min-w-0 flex-1 items-center gap-3 [font:inherit]', disabled && 'opacity-50') },
                iconMode ? (
                  <>
                    {startArrow}
                    {titleText}
                  </>
                ) : (
                  <button
                    {...buttonProps}
                    className={cx('flex min-w-0 flex-1 items-center gap-3 text-left outline-none [font:inherit]', disabled ? 'cursor-not-allowed' : 'cursor-pointer')}
                  >
                    {startArrow}
                    {titleText}
                  </button>
                )
              )}
              {reason && (
                <span id={reasonId} data-collapse-reason="" className="basis-full text-xs text-ink/75 sm:basis-auto dark:text-ink-dark/75">
                  {reason}
                </span>
              )}
              {item.extra && (
                // clicks on extra (e.g. a settings button) should not toggle the panel
                <span {...part('extra', 'flex shrink-0 items-center')} onClick={(e) => e.stopPropagation()}>
                  {item.extra}
                </span>
              )}
              {endArrow}
            </div>
            {/* grid-rows 0fr -> 1fr animates the height without measuring it */}
            <div
              id={panelId}
              role="region"
              aria-labelledby={labelId}
              data-collapse-panel={key}
              data-collapse-settled={settled || undefined}
              hidden={!keep || settled}
              {...part('panel', cx('grid transition-[grid-template-rows] duration-200 ease-in-out', isOpen ? 'grid-rows-[1fr] starting:grid-rows-[0fr]' : 'grid-rows-[0fr]'))}
            >
              {/* inert while closing; a settled closed panel is hidden="until-found" instead, so find still reaches it */}
              <div className="overflow-hidden" inert={(!isOpen && !settled) || undefined}>
                {keep && (
                  <div
                    {...part(
                      'content',
                      cx(
                        s.body,
                        separated
                          ? 'border-t border-black/5 dark:border-white/10'
                          : !ghost && 'border-t border-line bg-surface dark:border-line-dark dark:bg-surface-dark'
                      )
                    )}
                  >
                    {item.children}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
