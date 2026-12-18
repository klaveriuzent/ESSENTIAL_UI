import { Fragment, useEffect, useId, useMemo, useRef, useState } from 'react';
import { groupCommands, isMacPlatform, matchHotkey, nextEnabled, parseHotkey, rankCommands, shortcutKeys } from '@klaveriuzent/essential-ui-core/CommandPalette/command.js';
import type { CommandMatch } from '@klaveriuzent/essential-ui-core/CommandPalette/command.js';
import {
  COMMAND_PALETTE_DESCRIPTION,
  COMMAND_PALETTE_EMPTY,
  COMMAND_PALETTE_FOOTER,
  COMMAND_PALETTE_GROUP,
  COMMAND_PALETTE_GROUP_TITLE,
  COMMAND_PALETTE_INPUT,
  COMMAND_PALETTE_KBD,
  COMMAND_PALETTE_LABEL,
  COMMAND_PALETTE_LIST,
  COMMAND_PALETTE_MARK,
  COMMAND_PALETTE_MASK,
  COMMAND_PALETTE_SEARCH,
  COMMAND_PALETTE_SHORTCUT,
  COMMAND_PALETTE_TEXT,
  commandPaletteIconClass,
  commandPaletteItemClass,
  commandPalettePanelClass,
} from '@klaveriuzent/essential-ui-core/recipes/command-palette.js';
import type { CommandPalettePart } from '@klaveriuzent/essential-ui-core/recipes/command-palette.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { Loader2, Search } from '../../lib/icons.tsx';
import { useOverlay, usePresence } from '../../lib/overlay.ts';
import { useIcons } from '../ConfigProvider/icons.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { createPortal } from '../ConfigProvider/portal.tsx';
import type { KeyboardEvent, ReactNode } from 'react';

export type { CommandPalettePart };

/** One command of a CommandPalette. */
export interface CommandPaletteItem {
  /** Unique key. */
  key: string;
  /** Text shown and searched. */
  label: ReactNode;
  /** Search text when the label is not plain text. */
  text?: string;
  /** Second line, also searched. */
  description?: ReactNode;
  icon?: ReactNode;
  /** Group title the command is listed under. */
  group?: string;
  /** Extra words that find it ("po" for "Purchase Order"). */
  keywords?: string[];
  /** Shortcut shown on the right, e.g. "mod+shift+n" (Ctrl / Cmd). Display only. */
  shortcut?: string;
  disabled?: boolean;
  /** A page to open when chosen and onSelect is not given. */
  href?: string;
  /** Runs when chosen. */
  onSelect?: () => void;
}

export interface CommandPaletteProps extends PartProps<CommandPalettePart> {
  /** The commands. */
  items: CommandPaletteItem[];
  /** Shown (controlled). */
  open?: boolean;
  /** Shown at first. @default false */
  defaultOpen?: boolean;
  /** Opened or closed (hotkey, Esc, a click outside, a chosen command). */
  onOpenChange?: (open: boolean) => void;
  /** A command was chosen (after its own onSelect). */
  onSelect?: (item: CommandPaletteItem) => void;
  /** Shortcut that opens and closes it anywhere on the page; false for none. @default 'mod+k' (Ctrl+K, Cmd+K on a Mac) */
  hotkey?: string | false;
  /** Extra results for the typed text, e.g. documents found on the server. Called 200 ms after typing stops. */
  search?: (query: string) => CommandPaletteItem[] | PromiseLike<CommandPaletteItem[]>;
  /** Most commands listed at once. @default 50 */
  limit?: number;
  /** Close after a command is chosen. @default true */
  closeOnSelect?: boolean;
  /** Width of the dialog (number = px). @default 640 */
  width?: number | string;
  /** Keyboard hints at the bottom. @default true */
  footer?: boolean | ReactNode;
  /** Texts. */
  locale?: Partial<typeof DEFAULT_LOCALE>;
}

const DEFAULT_LOCALE = {
  placeholder: 'Type a command or search...',
  label: 'Command palette',
  emptyText: 'No results',
  searching: 'Searching...',
  navigate: 'to move',
  choose: 'to open',
  close: 'to close',
  results: (n: number) => `${n} ${n === 1 ? 'result' : 'results'}`,
};

const ICONS = { Loader2, Search };
// stable empty list, so `ranked` is not recomputed while there is no answer
const NO_ITEMS: CommandPaletteItem[] = [];

/** Bolds the part of the label that matched. */
function Marked({ text, range, className }: { text: string; range: [number, number] | null; className: string }) {
  if (!range) return text;
  return (
    <>
      {text.slice(0, range[0])}
      <mark className={className}>{text.slice(range[0], range[1])}</mark>
      {text.slice(range[1])}
    </>
  );
}

/**
 * A search box for commands and pages, opened with Ctrl+K (Cmd+K on a Mac) from anywhere in the app:
 * go to a page, create a document, run an action, or find a record by number. Arrow keys move, Enter
 * opens, Esc closes; matches rank by how well the label fits what was typed. `search` adds results from
 * the server (e.g. PO numbers).
 * Defaults for every CommandPalette can come from <ConfigProvider components={{ CommandPalette: {...} }}>.
 */
export default function CommandPalette(props: CommandPaletteProps) {
  const {
    items,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    onSelect,
    hotkey = 'mod+k',
    search,
    limit = 50,
    closeOnSelect = true,
    width = 640,
    footer = true,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
  } = useComponentProps('CommandPalette', props);
  const locale = useComponentLocale('CommandPalette', DEFAULT_LOCALE, localeProp);
  const icons = useIcons(ICONS);
  const slot = slots('command-palette', { className, style, classNames, styles });
  const id = useId();
  const listId = `${id}-list`;

  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const open = openProp ?? innerOpen;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  };
  const latestOpen = useRef({ open, setOpen });
  latestOpen.current = { open, setOpen };

  // the hotkey works anywhere on the page, also while the palette is closed
  const mac = useMemo(() => isMacPlatform(), []);
  useEffect(() => {
    const parsed = hotkey ? parseHotkey(hotkey) : null;
    if (!parsed) return undefined;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (!matchHotkey(e, parsed, mac)) return;
      e.preventDefault();
      latestOpen.current.setOpen(!latestOpen.current.open);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [hotkey, mac]);

  const { mounted, visible } = usePresence(open, 150);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useOverlay(open, { onEscape: () => setOpen(false), panelRef });

  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  // every opening starts with an empty box and the focus in it
  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActive(0);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  // results from `search`, 200 ms after typing stops; a newer query drops the answer of an older one.
  // `search` is read from a ref, so an inline function (new on every render) does not restart the wait.
  const searchRef = useRef(search);
  searchRef.current = search;
  const hasSearch = !!search;
  const [answer, setAnswer] = useState<{ query: string; list: CommandPaletteItem[] }>({ query: '', list: [] });
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    const q = query.trim();
    if (!hasSearch || !open || !q) {
      setAnswer({ query: '', list: [] });
      setSearching(false);
      return undefined;
    }
    let live = true;
    setSearching(true);
    const t = setTimeout(() => {
      Promise.resolve(searchRef.current?.(q)).then(
        (list) => {
          if (!live) return;
          setAnswer({ query: q, list: Array.isArray(list) ? list : [] });
          setSearching(false);
        },
        () => live && setSearching(false)
      );
    }, 200);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [query, open, hasSearch]);
  // only the answer to the query in the box counts: an older one can't be picked while a newer one loads
  const found = answer.query === query.trim() ? answer.list : NO_ITEMS;

  const ranked = useMemo(() => {
    const own = rankCommands(items, query, limit);
    const seen = new Set(own.map((m) => m.item.key));
    const extra = rankCommands(
      found.filter((f) => !seen.has(f.key)),
      '',
      limit
    );
    return [...own, ...extra].slice(0, limit) as CommandMatch<CommandPaletteItem>[];
  }, [items, query, limit, found]);
  const groups = groupCommands(ranked);
  const flat = groups.flatMap((g) => g.matches);
  const current = flat[active] && !flat[active].item.disabled ? active : nextEnabled(flat.map((m) => m.item), active - 1, 1);

  // keep the active option in view
  useEffect(() => {
    if (current < 0) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${current}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [current]);

  const choose = (item: CommandPaletteItem | undefined) => {
    if (!item || item.disabled) return;
    if (closeOnSelect) setOpen(false);
    if (item.onSelect) item.onSelect();
    else if (item.href && typeof window !== 'undefined') window.location.assign(item.href);
    onSelect?.(item);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    const list = flat.map((m) => m.item);
    if (!list.length) return;
    let to: number | null = null;
    if (e.key === 'ArrowDown') to = nextEnabled(list, current, 1);
    else if (e.key === 'ArrowUp') to = nextEnabled(list, current < 0 ? 0 : current, -1);
    else if (e.key === 'Home' && e.ctrlKey) to = nextEnabled(list, -1, 1);
    else if (e.key === 'End' && e.ctrlKey) to = nextEnabled(list, list.length, -1);
    else if (e.key === 'Enter') {
      e.preventDefault();
      choose(list[current]);
      return;
    }
    if (to !== null && to >= 0) {
      e.preventDefault();
      setActive(to);
    }
  };

  if (!mounted || typeof document === 'undefined') return null;

  let index = -1;
  const keys = (shortcut: string) => (
    <span {...slot('shortcut', COMMAND_PALETTE_SHORTCUT)} aria-hidden="true">
      {shortcutKeys(shortcut, mac).map((k, i) => (
        <kbd key={i} className={COMMAND_PALETTE_KBD}>
          {k}
        </kbd>
      ))}
    </span>
  );
  const activeId = current >= 0 ? `${id}-opt-${current}` : undefined;

  return createPortal(
    <div data-popup="" {...slot('root', cx('fixed inset-0 z-[1050]', !visible && 'pointer-events-none'))}>
      <div aria-hidden="true" {...slot('mask', cx(COMMAND_PALETTE_MASK, !visible && 'opacity-0'))} onMouseDown={() => setOpen(false)} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={locale.label}
        {...slot('panel', commandPalettePanelClass(visible), { maxWidth: typeof width === 'number' ? `${width}px` : width })}
      >
        <div {...slot('search', COMMAND_PALETTE_SEARCH)}>
          <icons.Search aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={activeId}
            aria-label={locale.placeholder}
            placeholder={locale.placeholder}
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            {...slot('input', COMMAND_PALETTE_INPUT)}
          />
          {searching && <icons.Loader2 aria-hidden="true" className="animate-spin" />}
        </div>
        <div ref={listRef} id={listId} role="listbox" aria-label={locale.label} {...slot('list', COMMAND_PALETTE_LIST)}>
          {flat.length === 0 ? (
            <div role="presentation" {...slot('empty', COMMAND_PALETTE_EMPTY)}>
              {searching ? locale.searching : locale.emptyText}
            </div>
          ) : (
            groups.map((g) => {
              const titleId = `${id}-g-${g.group}`;
              const options = g.matches.map((m) => {
                index += 1;
                const i = index;
                const it = m.item;
                const isActive = i === current;
                return (
                  <div
                    key={it.key}
                    id={`${id}-opt-${i}`}
                    data-index={i}
                    role="option"
                    aria-selected={isActive}
                    aria-disabled={it.disabled || undefined}
                    onMouseMove={() => !it.disabled && i !== current && setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(it)}
                    {...slot('item', commandPaletteItemClass({ active: isActive, disabled: it.disabled }))}
                  >
                    {it.icon !== undefined && <span {...slot('icon', commandPaletteIconClass(isActive))}>{it.icon}</span>}
                    <span className={COMMAND_PALETTE_TEXT}>
                      <span {...slot('label', COMMAND_PALETTE_LABEL)}>
                        {typeof it.label === 'string' || typeof it.label === 'number' ? <Marked text={m.labelText} range={m.range} className={COMMAND_PALETTE_MARK} /> : it.label}
                      </span>
                      {it.description !== undefined && it.description !== null && <span {...slot('description', COMMAND_PALETTE_DESCRIPTION)}>{it.description}</span>}
                    </span>
                    {it.shortcut && keys(it.shortcut)}
                  </div>
                );
              });
              return g.group ? (
                <div key={g.group} role="group" aria-labelledby={titleId} {...slot('group', COMMAND_PALETTE_GROUP)}>
                  <div id={titleId} role="presentation" {...slot('groupTitle', COMMAND_PALETTE_GROUP_TITLE)}>
                    {g.group}
                  </div>
                  {options}
                </div>
              ) : (
                <Fragment key="">{options}</Fragment>
              );
            })
          )}
        </div>
        <div className="sr-only" aria-live="polite">
          {query ? locale.results(flat.length) : ''}
        </div>
        {footer !== false && (
          <div {...slot('footer', COMMAND_PALETTE_FOOTER)}>
            {footer === true ? (
              <>
                <span className="flex items-center gap-1">
                  <kbd className={COMMAND_PALETTE_KBD}>↑</kbd>
                  <kbd className={COMMAND_PALETTE_KBD}>↓</kbd> {locale.navigate}
                </span>
                <span className="flex items-center gap-1">
                  <kbd className={COMMAND_PALETTE_KBD}>↵</kbd> {locale.choose}
                </span>
                <span className="flex items-center gap-1">
                  <kbd className={COMMAND_PALETTE_KBD}>Esc</kbd> {locale.close}
                </span>
              </>
            ) : (
              footer
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

/** The display keys of a shortcut ("mod+k" -> ["Ctrl", "K"], or ["⌘", "K"] on a Mac), e.g. for a button hint. */
CommandPalette.shortcutKeys = (shortcut: string): string[] => shortcutKeys(shortcut, isMacPlatform());
