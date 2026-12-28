import { Fragment, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ariaKeyShortcut,
  groupCommands,
  hotkeyAction,
  isMacPlatform,
  mergeResults,
  nextEnabled,
  parseHotkey,
  pushRecent,
  rankCommands,
  readRecent,
  shortcutKeys,
  writeRecent,
} from '@klaveriuzent/essential-ui-core/CommandPalette/command.js';
import type { CommandMatch } from '@klaveriuzent/essential-ui-core/CommandPalette/command.js';
import {
  COMMAND_PALETTE_DESCRIPTION,
  COMMAND_PALETTE_EMPTY,
  COMMAND_PALETTE_EMPTY_HINT,
  COMMAND_PALETTE_ERROR,
  COMMAND_PALETTE_FOOTER,
  COMMAND_PALETTE_GROUP,
  COMMAND_PALETTE_GROUP_TITLE,
  COMMAND_PALETTE_INPUT,
  COMMAND_PALETTE_KBD,
  COMMAND_PALETTE_LABEL,
  COMMAND_PALETTE_LINK_BUTTON,
  COMMAND_PALETTE_LIST,
  COMMAND_PALETTE_MARK,
  COMMAND_PALETTE_MASK,
  COMMAND_PALETTE_SEARCH,
  COMMAND_PALETTE_SHORTCUT,
  COMMAND_PALETTE_TEXT,
  COMMAND_PALETTE_TRIGGER,
  COMMAND_PALETTE_TRIGGER_TEXT,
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
import type { ButtonHTMLAttributes, KeyboardEvent, ReactNode } from 'react';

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
  /** Why it can't be chosen now, shown under the label while disabled. */
  disabledReason?: ReactNode;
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
  /** Keys of recently chosen commands, shown first under "Recently used" while the box is empty (controlled). */
  recent?: string[];
  /** Remembers the last 5 chosen commands in localStorage under this key and shows them first while the box is empty. */
  recentKey?: string;
  /** Texts. */
  locale?: Partial<typeof DEFAULT_LOCALE>;
}

/** CommandPalette.Trigger: a visible button that opens the palette and shows its shortcut. */
export interface CommandPaletteTriggerProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /** The shortcut shown on the right (and in aria-keyshortcuts); use the palette's own hotkey. false for none. @default 'mod+k' */
  hotkey?: string | false;
  /** Text of the button. @default locale "Search commands" */
  children?: ReactNode;
  /** Icon at the start; null for none. @default a search icon */
  icon?: ReactNode;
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
  searchLabel: 'Search commands',
  listLabel: 'Results',
  noResultsHint: (query: string) => `Nothing matches "${query}". Try other words.`,
  clear: 'Clear search',
  searchError: 'Could not load results from the server.',
  retry: 'Try again',
  recent: 'Recently used',
  trigger: 'Search commands',
};

const ICONS = { Loader2, Search };
// stable empty list, so `ranked` is not recomputed while there is no answer
const NO_ITEMS: CommandPaletteItem[] = [];
interface SearchAnswer {
  query: string;
  list: CommandPaletteItem[];
  failed: boolean;
}
const NO_ANSWER: SearchAnswer = { query: '', list: NO_ITEMS, failed: false };
// how many chosen commands recentKey keeps
const RECENT_MAX = 5;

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
    recent: recentProp,
    recentKey,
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
      // skipped: taken by another handler (an editor's own Ctrl+K), IME typing, or "/" typed into a text field
      const action = hotkeyAction(e, parsed, mac);
      if (action === 'skip') return;
      e.preventDefault();
      // a held-down shortcut repeats: only the first press opens or closes
      if (action === 'toggle') latestOpen.current.setOpen(!latestOpen.current.open);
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
  const [storedRecent, setStoredRecent] = useState<string[]>([]);
  // every opening starts with an empty box and the focus in it
  useEffect(() => {
    if (!open) return undefined;
    setQuery('');
    setActive(0);
    setStoredRecent(readRecent(recentKey));
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
    // recentKey is read on opening only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const recentKeys = recentProp ?? storedRecent;

  // results from `search`, 200 ms after typing stops; a newer query drops the answer of an older one.
  // `search` is read from a ref, so an inline function (new on every render) does not restart the wait.
  const searchRef = useRef(search);
  searchRef.current = search;
  const hasSearch = !!search;
  const [answer, setAnswer] = useState<SearchAnswer>(NO_ANSWER);
  // bumped by "Try again" to run the same query once more
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const q = query.trim();
    if (!hasSearch || !open || !q) {
      setAnswer(NO_ANSWER);
      return undefined;
    }
    let live = true;
    const t = setTimeout(() => {
      let result: ReturnType<NonNullable<typeof search>> | undefined;
      try {
        result = searchRef.current?.(q);
      } catch (err) {
        // a search that throws right away fails like a rejected promise
        result = Promise.reject(err);
      }
      Promise.resolve(result).then(
        (list) => {
          if (live) setAnswer({ query: q, list: Array.isArray(list) ? list : NO_ITEMS, failed: false });
        },
        () => {
          if (live) setAnswer({ query: q, list: NO_ITEMS, failed: true });
        }
      );
    }, 200);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [query, open, hasSearch, attempt]);
  // only the answer to the query in the box counts: an older one can't be picked while a newer one loads
  const trimmed = query.trim();
  const settled = hasSearch && !!trimmed && answer.query === trimmed;
  const found = settled && !answer.failed ? answer.list : NO_ITEMS;
  const searching = hasSearch && !!trimmed && !settled;
  const failed = settled && answer.failed;
  const retry = () => {
    setAnswer(NO_ANSWER);
    setAttempt((n) => n + 1);
    inputRef.current?.focus();
  };

  const groups = useMemo(() => {
    // an empty box lists the recently used commands first, under their own title
    if (!trimmed && recentKeys.length) {
      const byKey = new Map(items.map((it) => [it.key, it]));
      const recentItems = [...new Set(recentKeys)].map((k) => byKey.get(k)).filter((it): it is CommandPaletteItem => !!it);
      if (recentItems.length) {
        const max = Math.max(1, limit);
        const shown = recentItems.slice(0, max);
        const taken = new Set(shown.map((it) => it.key));
        const head = { group: locale.recent, matches: rankCommands(shown, '', max) };
        const rest = max > shown.length ? groupCommands(rankCommands(items.filter((it) => !taken.has(it.key)), '', max - shown.length)) : [];
        return [head, ...rest];
      }
    }
    const own = rankCommands(items, query, limit);
    const extra = rankCommands(found, '', limit);
    return groupCommands(mergeResults(own, extra, limit) as CommandMatch<CommandPaletteItem>[]);
  }, [items, query, trimmed, limit, found, recentKeys, locale.recent]);
  const flat = groups.flatMap((g) => g.matches);
  const current = flat[active] && !flat[active].item.disabled ? active : nextEnabled(flat.map((m) => m.item), active - 1, 1);

  // keep the active option in view
  useEffect(() => {
    if (current < 0) return;
    listRef.current?.querySelector<HTMLElement>(`[data-index="${current}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [current]);

  const choose = (item: CommandPaletteItem | undefined) => {
    if (!item || item.disabled) return;
    if (recentKey) {
      // read again: another palette (or tab) may have written since this one opened
      const next = pushRecent(readRecent(recentKey), item.key, RECENT_MAX);
      writeRecent(recentKey, next);
      setStoredRecent(next);
    }
    if (closeOnSelect) setOpen(false);
    if (item.onSelect) item.onSelect();
    else if (item.href && typeof window !== 'undefined') window.location.assign(item.href);
    onSelect?.(item);
  };

  const clear = () => {
    setQuery('');
    setActive(0);
    inputRef.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) {
      // Esc while an IME is composing cancels the composition only, it must not close the palette
      if (e.key === 'Escape') e.stopPropagation();
      return;
    }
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
  // one message for screen readers: "Searching..." while the server is asked, then a single count
  const status = !trimmed ? '' : searching ? locale.searching : failed ? `${locale.searchError} ${locale.results(flat.length)}` : locale.results(flat.length);
  // keeps the focus in the box when a button inside the palette is clicked
  const keepFocus = (e: { preventDefault: () => void }) => e.preventDefault();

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
            aria-label={locale.searchLabel}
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
        <div ref={listRef} id={listId} role="listbox" aria-label={locale.listLabel} hidden={flat.length === 0} {...slot('list', COMMAND_PALETTE_LIST)}>
          {flat.length > 0 &&
            groups.map((g, gi) => {
              // by position: a group name may hold spaces, which would split aria-labelledby into several ids
              const titleId = `${id}-g-${gi}`;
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
                      {it.disabled && it.disabledReason !== undefined && it.disabledReason !== null && it.disabledReason !== '' && (
                        <span {...slot('description', COMMAND_PALETTE_DESCRIPTION)}>{it.disabledReason}</span>
                      )}
                    </span>
                    {it.shortcut && keys(it.shortcut)}
                  </div>
                );
              });
              return g.group ? (
                <div key={gi} role="group" aria-labelledby={titleId} {...slot('group', COMMAND_PALETTE_GROUP)}>
                  <div id={titleId} role="presentation" {...slot('groupTitle', COMMAND_PALETTE_GROUP_TITLE)}>
                    {g.group}
                  </div>
                  {options}
                </div>
              ) : (
                <Fragment key={gi}>{options}</Fragment>
              );
            })}
        </div>
        {flat.length === 0 && !failed && (
          <div {...slot('empty', COMMAND_PALETTE_EMPTY)}>
            {searching ? (
              locale.searching
            ) : (
              <>
                {locale.emptyText}
                {trimmed && (
                  <>
                    <span className={COMMAND_PALETTE_EMPTY_HINT}>{locale.noResultsHint(trimmed)}</span>
                    <button type="button" className={cx(COMMAND_PALETTE_LINK_BUTTON, 'mt-2')} onMouseDown={keepFocus} onClick={clear}>
                      {locale.clear}
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        )}
        {failed && (
          // the message is read through the live region below; local results above stay usable
          <div {...slot('error', COMMAND_PALETTE_ERROR)}>
            <span className="min-w-0 break-words">{locale.searchError}</span>
            <button type="button" className={COMMAND_PALETTE_LINK_BUTTON} onMouseDown={keepFocus} onClick={retry}>
              {locale.retry}
            </button>
          </div>
        )}
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {status}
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

/**
 * A visible button that opens the palette, with its shortcut on the right ("Search commands  Ctrl K"), so people
 * who don't know the shortcut can find it. Wire it with onClick: <CommandPalette.Trigger onClick={() => setOpen(true)} />.
 */
function CommandPaletteTrigger({ hotkey = 'mod+k', children, icon, className, type = 'button', ...rest }: CommandPaletteTriggerProps) {
  const locale = useComponentLocale('CommandPalette', DEFAULT_LOCALE);
  const icons = useIcons(ICONS);
  // read after mounting: the server can't tell a Mac, and the first client render must match it
  const [mac, setMac] = useState(false);
  useEffect(() => setMac(isMacPlatform()), []);
  const keys = hotkey ? shortcutKeys(hotkey, mac) : [];
  return (
    <button type={type} aria-keyshortcuts={hotkey ? ariaKeyShortcut(hotkey, mac) : undefined} data-slot="command-palette-trigger" className={cx(COMMAND_PALETTE_TRIGGER, className)} {...rest}>
      {icon === undefined ? <icons.Search aria-hidden="true" /> : icon}
      <span className={COMMAND_PALETTE_TRIGGER_TEXT}>{children ?? locale.trigger}</span>
      {keys.length > 0 && (
        <span className={COMMAND_PALETTE_SHORTCUT} aria-hidden="true">
          {keys.map((k, i) => (
            <kbd key={i} className={COMMAND_PALETTE_KBD}>
              {k}
            </kbd>
          ))}
        </span>
      )}
    </button>
  );
}

CommandPalette.Trigger = CommandPaletteTrigger;

/** The display keys of a shortcut ("mod+k" -> ["Ctrl", "K"], or ["⌘", "K"] on a Mac), e.g. for a button hint. */
CommandPalette.shortcutKeys = (shortcut: string): string[] => shortcutKeys(shortcut, isMacPlatform());
