import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { CircleCheck, MessageSquare, Paperclip, Pencil, Reply, Send, Trash2, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { fullTime, relativeTime, toDate } from '@klaveriuzent/essential-ui-core/time.js';
import { useNow } from '../../lib/useNow.ts';
import Avatar, { initialsOf } from '../Avatar/Avatar.tsx';
import Button from '../Button/Button.tsx';
import Tooltip from '../Tooltip/Tooltip.tsx';
import { insertMention, matchNames, mentionQuery, mentionsIn, parseMentions } from '@klaveriuzent/essential-ui-core/CommentThread/mentions.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import { isMacPlatform } from '@klaveriuzent/essential-ui-core/CommandPalette/command.js';
import type { CSSProperties, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { DateInput } from '@klaveriuzent/essential-ui-core/time.js';

/** Parts of a CommentThread (classNames / styles keys; data-slot="comment-thread-<part>"). */
export type CommentThreadPart =
  | 'root'
  | 'filter'
  | 'list'
  | 'comment'
  | 'avatar'
  | 'author'
  | 'time'
  | 'body'
  | 'attachment'
  | 'actions'
  | 'replies'
  | 'activity'
  | 'editor'
  | 'empty';

/** A person: a name, or { name, src } with an avatar image. */
export type CommentPerson = string | { name: string; src?: string };

/** A file on a comment. */
export interface CommentAttachment {
  /** File name */
  name: string;
  /** Link to open the file */
  url?: string;
  /** Size text, e.g. '1.2 MB' */
  size?: ReactNode;
}

/** One entry of the stream: a comment, or an activity line. */
export interface CommentThreadItem {
  /** Unique key */
  key: string | number;
  /** 'activity' = one compact line with an icon. @default 'comment' */
  type?: 'comment' | 'activity';
  /** A name or { name, src } */
  author?: CommentPerson;
  /** The text (@mentions are highlighted) or your own content */
  content?: ReactNode;
  /** When it was written */
  time?: DateInput;
  /** Files */
  attachments?: CommentAttachment[];
  /** One level of replies */
  replies?: this[];
  /** Icon of an activity line */
  icon?: ReactNode;
  /** Theme color of an activity line's dot: primary, success, warning, danger, info */
  color?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'default' | (string & {});
  /** A resolved comment shows a "Resolved" mark (with onResolve: a Reopen button) */
  resolved?: boolean;
}

/** What onSubmit gets besides the text. */
export interface CommentSubmitInfo {
  /** Names @mentioned in the text */
  mentions: string[];
  /** Key of the comment this replies to */
  replyTo?: string | number;
  /** Files picked in the composer (with `attachment`) */
  files?: File[];
}

export interface CommentThreadProps<T extends CommentThreadItem = CommentThreadItem>
  extends Omit<HTMLAttributes<HTMLDivElement>, 'onSubmit' | 'className' | 'style' | 'children'>,
    PartProps<CommentThreadPart> {
  /** The stream. author is a name or { name, src }. type 'activity' = one compact line with icon and color (a theme color). replies = one level of replies. @default [] */
  items?: T[];
  /** Shows the composer; a rejected Promise keeps the text */
  onSubmit?: (text: string, info: CommentSubmitInfo) => void | Promise<unknown>;
  /** People who can be @mentioned (existing authors are added too). @default [] */
  users?: CommentPerson[];
  /** Avatar beside the composer */
  currentUser?: CommentPerson;
  /** oldest = oldest on top, composer below; newest = newest on top, composer above. @default 'oldest' */
  order?: 'oldest' | 'newest';
  /** All / Comments / Activity filter. @default when both are present */
  showFilter?: boolean;
  /** Reply button on comments. @default true */
  allowReply?: boolean;
  /** Empty text of the composer */
  placeholder?: string;
  /** Texts and lang for relative times ("2 jam yang lalu" with lang: 'id'). @default { lang: 'en', ... } */
  locale?: ComponentLocaleProp<'CommentThread'>;
  /** Own content of a comment (name, time, text, files); the avatar, Reply button and replies stay */
  commentRender?: { f(item: T, info: { depth: number }): ReactNode }['f'];
  /** Edit button on the current user's text comments; a rejected Promise keeps the edit open */
  onEdit?: { f(item: T, text: string, info: { mentions: string[] }): void | Promise<unknown> }['f'];
  /** Delete button on the current user's comments: the comment hides at once with Undo, onDelete runs after undoDelay */
  onDelete?: { f(item: T): void | Promise<unknown> }['f'];
  /** How long Undo is offered after Delete (ms). @default 5000 */
  undoDelay?: number;
  /** Resolve / Reopen button on top-level comments */
  onResolve?: { f(item: T, resolved: boolean): void | Promise<unknown> }['f'];
  /** Most characters a comment may have; a counter shows and Send waits until the text fits */
  maxLength?: number;
  /** Attach button in the composer; the files come in onSubmit's info.files. @default false */
  attachment?: boolean | { accept?: string; multiple?: boolean };
}

type CommentThreadTexts = ComponentLocale<'CommentThread'>;
type CommentFilter = 'all' | 'comments' | 'activity';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleCheck, MessageSquare, Paperclip, Pencil, Reply, Send, Trash2, X };

const DEFAULT_LOCALE = {
  placeholder: 'Write a comment… type @ to mention someone',
  replyPlaceholder: 'Write a reply…',
  send: 'Send',
  reply: 'Reply',
  cancel: 'Cancel',
  replies: (n) => (n === 1 ? '1 reply' : `${n} replies`),
  all: 'All',
  comments: 'Comments',
  activity: 'Activity',
  hint: 'Ctrl + Enter to send',
  empty: 'No comments yet. Start the conversation.',
  emptyReadOnly: 'No comments yet.',
  emptyActivity: 'No activity yet.',
  label: 'Your comment',
  replyLabel: 'Your reply',
  editLabel: 'Edit comment',
  replyTo: (name) => (name ? `Reply to ${name}` : 'Reply'),
  commentBy: (name, time) => [name ? `Comment by ${name}` : 'Comment', time].filter(Boolean).join(', '),
  failed: 'Comment not sent. Your text is still here.',
  editFailed: 'Changes not saved. Your text is still here.',
  retry: 'Try again',
  suggestions: (n) => (n === 1 ? '1 suggestion, use arrow keys to pick' : `${n} suggestions, use arrow keys to pick`),
  newComment: (name) => (name ? `New comment from ${name}` : 'New comment'),
  filterLabel: 'Show',
  edit: 'Edit',
  save: 'Save',
  delete: 'Delete',
  deleted: 'Comment deleted.',
  deleteFailed: 'Comment not deleted.',
  undo: 'Undo',
  resolve: 'Resolve',
  reopen: 'Reopen',
  resolvedMark: 'Resolved',
  attach: 'Attach files',
  newTab: 'opens in a new tab',
  removeFile: (name) => `Remove ${name}`,
  tooLong: (n) => (n === 1 ? '1 character too many' : `${n} characters too many`),
  lang: 'en',
} satisfies CommentThreadTexts;

/** Activity dot colors: [background, icon color]. */
const DOT: Record<string, string> = {
  primary: 'bg-primary/10 text-primary-strong dark:bg-primary/20 dark:text-primary-light',
  success: 'bg-success/10 text-success-strong dark:bg-success/20 dark:text-success-light',
  warning: 'bg-warning/15 text-amber-700 dark:text-warning',
  danger: 'bg-danger/10 text-danger-strong dark:bg-danger/20 dark:text-danger-light',
  info: 'bg-info/10 text-cyan-700 dark:bg-info/20 dark:text-info',
  default: 'bg-black/5 text-ink/65 dark:bg-white/10 dark:text-ink-dark/65',
};

const nameOf = (person: CommentPerson | null | undefined): string => (typeof person === 'string' ? person : (person?.name ?? ''));
const srcOf = (person: CommentPerson | null | undefined): string | undefined => (typeof person === 'string' ? undefined : person?.src);

const FACE = 'relative z-[1] shrink-0 ring-4 ring-surface dark:ring-surface-dark';

interface FaceProps {
  person: CommentPerson | undefined;
  size?: number;
  className?: string;
  style?: CSSProperties;
  slot?: string;
}

function Face({ person, size = 32, className = FACE, style, slot }: FaceProps) {
  const name = nameOf(person);
  return (
    <Avatar src={srcOf(person)} variant="gradient" seed={name} size={size} className={className} style={style} data-slot={slot} aria-hidden="true">
      {initialsOf(name)}
    </Avatar>
  );
}

/** Text with @mentions highlighted; other content is shown as is. */
function Content({ content, names }: { content: ReactNode; names: string[] }) {
  if (typeof content !== 'string') return content;
  return parseMentions(content, names).map((seg, i) =>
    seg.mention ? (
      <span key={i} className="rounded bg-primary/10 px-0.5 font-medium text-primary-strong dark:bg-primary/20 dark:text-primary-light">
        @{seg.mention}
      </span>
    ) : (
      seg.text
    )
  );
}

/** Text box with @mention suggestions (a combobox), Ctrl+Enter to send; onSubmit may return a Promise. */
interface ComposerProps {
  user?: CommentPerson;
  names: string[];
  label: string;
  placeholder: string;
  initial?: string;
  autoFocus?: boolean;
  /** focus the text box again after a successful send (the main composer stays on screen) */
  refocus?: boolean;
  onSubmit: (text: string, mentions: string[], files: File[]) => void | Promise<unknown>;
  onCancel?: () => void;
  /** the text on every change, to keep a draft */
  onDraft?: (text: string) => void;
  locale: CommentThreadTexts;
  compact?: boolean;
  maxLength?: number;
  attachment?: CommentThreadProps['attachment'];
  sendText?: string;
  failText?: string;
}

const TOUCH = 'pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-full pointer-coarse:after:min-h-11 pointer-coarse:after:min-w-11 pointer-coarse:after:-translate-1/2';

function Composer(props: ComposerProps) {
  const { user, names, label, placeholder, initial = '', autoFocus, refocus, onSubmit, onCancel, onDraft, locale, compact, maxLength, attachment, sendText, failText } = props;
  const { Send, Paperclip, X } = useIcons(ICONS);
  const id = useId();
  const [text, setText] = useState(initial);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState<{ start: number; query: string } | null>(null); // { start, query }
  const [pick, setPick] = useState(0);
  const ref = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const alive = useRef(true);
  const suggestions = query ? matchNames(names, query.query) : [];
  const open = suggestions.length > 0;
  const over = maxLength != null ? text.length - maxLength : -1;
  const canSend = !busy && (text.trim() !== '' || files.length > 0) && over <= 0;
  const fileOptions = typeof attachment === 'object' && attachment ? attachment : {};

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // grow with the text
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 240)}px`;
  }, [text]);

  useLayoutEffect(() => {
    if (!autoFocus || !ref.current) return;
    ref.current.focus();
    ref.current.setSelectionRange(initial.length, initial.length);
  }, [autoFocus]); // eslint-disable-line react-hooks/exhaustive-deps

  const change = (value: string) => {
    setText(value);
    onDraft?.(value);
  };

  const track = (value: string, caret: number) => {
    const q = mentionQuery(value, caret);
    setQuery(q);
    setPick(0);
  };

  const choose = (name: string) => {
    const el = ref.current;
    if (!el || !query) return; // suggestions (and so a choice) exist only while a query is open
    const next = insertMention(text, query, name, el.selectionStart);
    change(next.text);
    setQuery(null);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(next.caret, next.caret);
    });
  };

  const submit = async () => {
    const value = text.trim();
    if (!canSend) return;
    const sent = files;
    setBusy(true);
    setFailed(false);
    setQuery(null);
    try {
      await onSubmit(value, mentionsIn(value, names), sent);
      if (!alive.current) return;
      change('');
      setFiles([]);
      if (refocus) ref.current?.focus();
    } catch {
      // keep the text and files so they can be sent again
      if (!alive.current) return;
      setFailed(true);
      if (document.activeElement !== ref.current) ref.current?.focus();
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        setPick((p) => (p + (e.key === 'ArrowDown' ? 1 : -1) + suggestions.length) % suggestions.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        choose(suggestions[pick]);
        return;
      }
      if (e.key === 'Escape') {
        e.stopPropagation();
        setQuery(null);
        return;
      }
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      submit();
    } else if (e.key === 'Escape' && onCancel) onCancel();
  };

  // read after mounting: the server can't tell a Mac
  const [mac, setMac] = useState(false);
  useEffect(() => setMac(isMacPlatform()), []);

  const describedBy = cx(failed && `${id}-error`, maxLength != null && `${id}-count`, `${id}-hint`);

  return (
    <div className="flex gap-3">
      {user && <Face person={user} size={compact ? 24 : 32} />}
      <div className="relative min-w-0 flex-1">
        <label htmlFor={`${id}-text`} className="sr-only">
          {label}
        </label>
        <div
          className={cx(
            'rounded-lg border bg-surface transition-[border-color,box-shadow] focus-within:ring-2 dark:bg-surface-dark',
            failed || over > 0 ? 'border-danger focus-within:ring-danger/20' : 'border-line-field focus-within:border-primary focus-within:ring-primary/20 dark:border-line-dark'
          )}
        >
          <textarea
            ref={ref}
            id={`${id}-text`}
            rows={compact ? 1 : 2}
            value={text}
            placeholder={placeholder}
            readOnly={busy}
            role="combobox"
            aria-autocomplete="list"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? `${id}-list` : undefined}
            aria-activedescendant={open ? `${id}-opt-${pick}` : undefined}
            aria-describedby={describedBy}
            aria-invalid={over > 0 || undefined}
            onChange={(e) => {
              change(e.target.value);
              track(e.target.value, e.target.selectionStart);
            }}
            onClick={(e) => track(e.currentTarget.value, e.currentTarget.selectionStart)}
            onKeyDown={onKeyDown}
            onBlur={() =>
              setTimeout(() => {
                if (alive.current) setQuery(null);
              }, 120)
            }
            className="block w-full resize-none bg-transparent px-3 pt-2 text-sm leading-5 outline-none placeholder:text-ink/65 dark:placeholder:text-ink-dark/65"
          />
          {files.length > 0 && (
            <ul className="flex flex-wrap gap-1.5 px-2 pt-1.5">
              {files.map((f, i) => (
                <li key={i} className="flex max-w-60 items-center gap-1 rounded-md border border-line bg-page py-0.5 pr-0.5 pl-2 text-xs dark:border-line-dark dark:bg-page-dark">
                  <span className="truncate" title={f.name}>
                    {f.name}
                  </span>
                  <button
                    type="button"
                    aria-label={locale.removeFile(f.name)}
                    disabled={busy}
                    onClick={() => {
                      setFiles((list) => list.filter((_, j) => j !== i));
                      ref.current?.focus();
                    }}
                    className={cx('flex size-5 shrink-0 cursor-pointer items-center justify-center rounded text-ink/65 hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 [&_svg]:size-3', TOUCH)}
                  >
                    <X aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center justify-end gap-2 px-2 pb-2">
            {attachment && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  hidden
                  multiple={fileOptions.multiple ?? true}
                  accept={fileOptions.accept}
                  onChange={(e) => {
                    const picked = Array.from(e.target.files ?? []);
                    if (picked.length) setFiles((list) => [...list, ...picked]);
                    e.target.value = '';
                  }}
                />
                <Button size="small" type="text" icon={<Paperclip />} aria-label={locale.attach} disabled={busy} onClick={() => fileRef.current?.click()} />
              </>
            )}
            {/* narrow screens have no room to show it, but it is still read with the field */}
            <span id={`${id}-hint`} className="mr-auto pl-1 text-xs text-ink/65 max-sm:sr-only dark:text-ink-dark/65">
              {mac ? locale.hint.replace('Ctrl', '⌘') : locale.hint}
            </span>
            {maxLength != null && (
              <span id={`${id}-count`} className={cx('text-xs tabular-nums', over > 0 ? 'font-medium text-danger-strong dark:text-danger-light' : 'text-ink/65 dark:text-ink-dark/65')}>
                {over > 0 ? locale.tooLong(over) : `${text.length}/${maxLength}`}
              </span>
            )}
            {onCancel && (
              <Button size="small" type="text" onClick={onCancel}>
                {locale.cancel}
              </Button>
            )}
            <Button size="small" type="primary" icon={<Send />} loading={busy} disabled={!canSend && !busy} onClick={submit}>
              {sendText ?? locale.send}
            </Button>
          </div>
        </div>
        {/* a failed send is announced once; the text stays */}
        <div role="status" className="empty:hidden">
          {failed && (
            <p id={`${id}-error`} className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-danger-strong dark:text-danger-light">
              {failText ?? locale.failed}
              <button type="button" onClick={submit} className={cx('cursor-pointer font-medium underline underline-offset-2 hover:no-underline', TOUCH)}>
                {locale.retry}
              </button>
            </p>
          )}
        </div>
        <span role="status" className="sr-only">
          {open ? locale.suggestions(suggestions.length) : ''}
        </span>
        {open && (
          <ul
            id={`${id}-list`}
            role="listbox"
            aria-label={label}
            className="absolute top-full left-0 z-10 mt-1 w-64 max-w-full overflow-hidden rounded-md border border-line bg-surface py-1 shadow-lg dark:border-line-dark dark:bg-surface-dark"
          >
            {suggestions.map((name, i) => (
              <li
                key={name}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={i === pick}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setPick(i)}
                onClick={() => choose(name)}
                className={cx('flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-left text-sm pointer-coarse:min-h-11', i === pick && 'bg-black/5 dark:bg-white/10')}
              >
                <Avatar variant="gradient" seed={name} size={22} aria-hidden="true">
                  {initialsOf(name)}
                </Avatar>
                {name}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/**
 * A discussion with its activity log on a record page: comments with @mentions, attachments and replies,
 * mixed with system activity ("Rina approved this request"), and a composer.
 *
 * @param {{key, type?: 'comment'|'activity', author, content, time, attachments?: {name, url?, size?}[], replies?: object[], icon?, color?}[]} items
 *   author: a name or { name, src }; activity items show as one compact line with an icon (color: a theme color)
 * @param {(text: string, info: {mentions: string[], replyTo?: string}) => void|Promise} onSubmit   shows the composer;
 *   a rejected Promise keeps the text
 * @param {(string|{name, src?})[]} users      people who can be @mentioned
 * @param {string|{name, src?}} currentUser    avatar beside the composer
 * @param {'oldest'|'newest'} order             oldest first with the composer below (default), or newest first with it on top
 * @param {boolean} showFilter                  All / Comments / Activity switch (default: when both kinds are present)
 * @param {boolean} allowReply                  default true
 * @param {object} locale                       texts and `lang` for relative times
 * @param {(item, { depth }) => ReactNode} commentRender   own content of a comment (name, time, text and files);
 *   the avatar, the Reply button and the replies stay around it
 * @param {(item, text, { mentions }) => void|Promise} onEdit   Edit on the current user's text comments
 * @param {(item) => void|Promise} onDelete     Delete on the current user's comments: hidden at once with Undo, onDelete
 *   runs after undoDelay (default 5000 ms)
 * @param {(item, resolved) => void|Promise} onResolve   Resolve / Reopen on top-level comments (item.resolved)
 * @param {number} maxLength                    most characters; a counter shows and Send waits until the text fits
 * @param {boolean|{accept?, multiple?}} attachment   attach button; the files come in onSubmit's info.files
 * @param {object} classNames / styles          class / style per part: root, filter, list, comment, avatar, author,
 *   time, body, attachment, actions, replies, activity, editor, empty (parts carry data-slot="comment-thread-<part>")
 * Defaults for every CommentThread can come from <ConfigProvider components={{ CommentThread: {...} }}>.
 */
export default function CommentThread<T extends CommentThreadItem = CommentThreadItem>(props: CommentThreadProps<T>) {
  const {
    items = [],
    onSubmit,
    users = [],
    currentUser,
    order = 'oldest',
    showFilter,
    allowReply = true,
    placeholder,
    locale: localeProp,
    commentRender,
    onEdit,
    onDelete,
    undoDelay = 5000,
    onResolve,
    maxLength,
    attachment = false,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('CommentThread', props);
  const slot = slots('comment-thread', { className, style, classNames, styles });
  const { CircleCheck, MessageSquare, Paperclip, Pencil, Reply, Trash2 } = useIcons(ICONS);
  const locale = useComponentLocale('CommentThread', DEFAULT_LOCALE, localeProp);
  const now = useNow(60000);
  type Key = T['key'];
  const [filter, setFilter] = useState<CommentFilter>('all');
  const [replyTo, setReplyTo] = useState<Key | null>(null);
  const [editing, setEditing] = useState<Key | null>(null);
  // deleted comments: hidden while Undo is offered, and after onDelete went through
  const [hidden, setHidden] = useState<ReadonlySet<Key>>(() => new Set());
  const [news, setNews] = useState('');
  const drafts = useRef(new Map<string, string>()); // unsent reply / edit text per comment
  const buttons = useRef(new Map<string, HTMLElement>()); // action buttons, to put focus back
  const focusNext = useRef<string | null>(null);
  const pending = useRef(new Map<Key, { item: T; timer: ReturnType<typeof setTimeout> }>());
  const alive = useRef(true);
  const latest = useRef({ onDelete, locale });
  latest.current = { onDelete, locale };
  const me = nameOf(currentUser);

  const userNames = users.map(nameOf);
  const authorNames: string[] = [];
  const collect = (list: T[]) =>
    list.forEach((it) => {
      if (it.author) authorNames.push(nameOf(it.author));
      if (it.replies) collect(it.replies);
    });
  collect(items);
  const names = [...new Set([...userNames, ...authorNames])].filter(Boolean);

  // focus goes back to the button that opened a reply / edit, or to Undo after Delete
  useEffect(() => {
    const id = focusNext.current;
    if (id == null) return;
    focusNext.current = null;
    buttons.current.get(id)?.focus();
  });
  const keep = (id: string) => (el: HTMLElement | null) => {
    if (el) buttons.current.set(id, el);
    else buttons.current.delete(id);
  };

  // comments from other people that show up later are announced (politely, focus stays)
  const seen = useRef<Set<Key> | null>(null);
  useEffect(() => {
    const keys = new Set<Key>();
    const fresh: T[] = [];
    const walk = (list: T[]) =>
      list.forEach((it) => {
        keys.add(it.key);
        if (seen.current && !seen.current.has(it.key) && it.type !== 'activity' && (!me || nameOf(it.author) !== me)) fresh.push(it);
        if (it.replies) walk(it.replies);
      });
    walk(items);
    seen.current = keys;
    if (fresh.length) setNews(latest.current.locale.newComment(nameOf(fresh[fresh.length - 1].author)));
  }, [items, me]);

  const commitDelete = (key: Key) => {
    const entry = pending.current.get(key);
    if (!entry) return;
    clearTimeout(entry.timer);
    pending.current.delete(key);
    if (alive.current) setHidden((s) => new Set(s)); // the Undo line goes
    Promise.resolve()
      .then(() => latest.current.onDelete?.(entry.item))
      .catch(() => {
        if (!alive.current) return;
        setHidden((s) => {
          const next = new Set(s);
          next.delete(key);
          return next;
        });
        setNews(latest.current.locale.deleteFailed);
      });
  };
  // a delete still waiting for its undo time goes through when the thread unmounts
  useEffect(() => {
    alive.current = true;
    const map = pending.current;
    return () => {
      alive.current = false;
      [...map.keys()].forEach(commitDelete);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const remove = (it: T) => {
    if (pending.current.has(it.key)) return;
    pending.current.set(it.key, { item: it, timer: setTimeout(() => commitDelete(it.key), undoDelay) });
    setHidden((s) => new Set(s).add(it.key));
    if (replyTo === it.key) setReplyTo(null);
    if (editing === it.key) setEditing(null);
    setNews(locale.deleted);
    focusNext.current = `u:${String(it.key)}`;
  };
  const undo = (it: T) => {
    const entry = pending.current.get(it.key);
    if (entry) clearTimeout(entry.timer);
    pending.current.delete(it.key);
    setHidden((s) => {
      const next = new Set(s);
      next.delete(it.key);
      return next;
    });
    focusNext.current = `d:${String(it.key)}`;
  };

  const closeReply = (key: Key) => {
    setReplyTo(null);
    focusNext.current = `r:${String(key)}`;
  };
  const closeEdit = (key: Key) => {
    setEditing(null);
    focusNext.current = `e:${String(key)}`;
  };
  const draft = (id: string) => (text: string) => {
    if (text) drafts.current.set(id, text);
    else drafts.current.delete(id);
  };

  const isActivity = (it: T) => it.type === 'activity';
  const hasBoth = items.some(isActivity) && items.some((it) => !isActivity(it));
  const filterOn = showFilter ?? hasBoth;
  let shown = items.filter((it) => filter === 'all' || (filter === 'activity') === isActivity(it));
  if (order === 'newest') shown = [...shown].reverse();
  const gone = (it: T) => hidden.has(it.key) && !pending.current.has(it.key);
  shown = shown.filter((it) => !gone(it));

  // part props once per render, not per comment
  const timeProps = slot('time', 'rounded text-xs text-ink/65 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary dark:text-ink-dark/65');
  const activityProps = slot('activity', 'flex items-center gap-3 py-1.5');
  const comment0 = slot('comment', 'flex gap-3 py-2');
  const comment1 = slot('comment', 'flex gap-3 pt-3');
  const faceClass = slot.cls('avatar', FACE);
  const faceStyle = slot.sty('avatar');
  const authorProps = slot('author', 'text-sm font-semibold');
  const bodyProps = slot('body', 'mt-1 text-sm leading-relaxed break-words whitespace-pre-wrap text-ink/85 dark:text-ink-dark/85');
  const fileBase = 'flex max-w-60 items-center gap-1.5 rounded-md border border-line bg-page px-2 py-1 text-xs dark:border-line-dark dark:bg-page-dark';
  const fileProps = slot('attachment', fileBase);
  const fileLinkProps = slot('attachment', cx(fileBase, 'transition-colors hover:border-primary/50 hover:text-primary dark:hover:text-primary-light'));
  const actionsProps = slot(
    'actions',
    cx(
      'inline-flex min-h-6 cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-xs font-medium text-ink/65 transition-colors hover:bg-black/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-primary dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-3.5',
      TOUCH
    )
  );
  const repliesProps = slot('replies', 'mt-1 border-l-2 border-line pl-3 dark:border-line-dark');

  const time = (t: DateInput | undefined) => {
    if (t == null || t === '') return null;
    const d = toDate(t);
    const valid = !Number.isNaN(+d);
    return (
      <Tooltip title={valid ? fullTime(d, locale.lang) : undefined}>
        <time dateTime={valid ? d.toISOString() : undefined} tabIndex={valid ? 0 : undefined} {...timeProps}>
          {relativeTime(t, now, locale.lang)}
        </time>
      </Tooltip>
    );
  };
  const fullOf = (t: DateInput | undefined) => {
    if (t == null || t === '') return '';
    const d = toDate(t);
    return Number.isNaN(+d) ? '' : fullTime(d, locale.lang);
  };

  const activity = (it: T) => (
    <li key={it.key} {...activityProps}>
      <span className="flex w-8 shrink-0 justify-center" aria-hidden="true">
        <span className={cx('relative z-[1] flex size-6 items-center justify-center rounded-full ring-4 ring-surface dark:ring-surface-dark [&_svg]:size-3.5', DOT[it.color ?? 'default'] ?? DOT.default)}>
          {it.icon ?? <span className="size-1.5 rounded-full bg-current" />}
        </span>
      </span>
      <p className="min-w-0 text-sm text-ink/65 dark:text-ink-dark/65">
        {it.author && <span className="font-medium text-ink dark:text-ink-dark">{nameOf(it.author)} </span>}
        <Content content={it.content} names={names} />{' '}
        <span className="text-ink/65 dark:text-ink-dark/65" aria-hidden="true">
          ·
        </span>{' '}
        {time(it.time)}
      </p>
    </li>
  );

  const files = (it: T) =>
    (it.attachments?.length ?? 0) > 0 && (
      <div className="mt-2 flex flex-wrap gap-2">
        {it.attachments?.map((f, i) => {
          const body = (
            <>
              <Paperclip className="size-3.5 shrink-0 text-ink/65 dark:text-ink-dark/65" aria-hidden="true" />
              <span className="truncate">{f.name}</span>
              {f.size && <span className="shrink-0 text-ink/65 dark:text-ink-dark/65">{f.size}</span>}
            </>
          );
          return f.url ? (
            <a key={i} href={f.url} target="_blank" rel="noreferrer" title={f.name} {...fileLinkProps}>
              {body}
              <span className="sr-only"> ({locale.newTab})</span>
            </a>
          ) : (
            <span key={i} title={f.name} {...fileProps}>
              {body}
            </span>
          );
        })}
      </div>
    );

  const comment = (it: T, depth = 0): ReactNode => {
    const k = String(it.key);
    const author = nameOf(it.author);
    if (gone(it)) return null;
    if (hidden.has(it.key))
      return (
        <li key={it.key} className={depth ? 'pt-3' : 'py-2'}>
          <p className="flex flex-wrap items-center gap-2 pl-11 text-sm text-ink/65 dark:text-ink-dark/65">
            {locale.deleted}
            <button ref={keep(`u:${k}`)} type="button" onClick={() => undo(it)} {...actionsProps}>
              {locale.undo}
            </button>
          </p>
        </li>
      );
    const own = !!me && author === me;
    const canEdit = !!onEdit && own && typeof it.content === 'string';
    const isEditing = canEdit && editing === it.key;
    const canReply = allowReply && !!onSubmit && depth === 0;
    const count = it.replies?.length ?? 0;
    const editor = (
      <div className="mt-1">
        <Composer
          names={names}
          compact
          autoFocus
          initial={drafts.current.get(`e:${k}`) ?? (it.content as string)}
          label={locale.editLabel}
          placeholder=""
          sendText={locale.save}
          failText={locale.editFailed}
          maxLength={maxLength}
          locale={locale}
          onDraft={draft(`e:${k}`)}
          onCancel={() => closeEdit(it.key)}
          onSubmit={async (text, mentions) => {
            await onEdit?.(it, text, { mentions });
            drafts.current.delete(`e:${k}`);
            closeEdit(it.key);
          }}
        />
      </div>
    );
    return (
      <li key={it.key}>
        <article aria-label={locale.commentBy(author, fullOf(it.time))} {...(depth ? comment1 : comment0)}>
          <Face person={it.author} size={depth ? 24 : 32} className={faceClass} style={faceStyle} slot="comment-thread-avatar" />
          <div className="min-w-0 flex-1">
            {commentRender ? (
              <>
                {commentRender(it, { depth })}
                {isEditing && editor}
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span {...authorProps}>{author}</span>
                  {time(it.time)}
                  {it.resolved && (
                    <span className="inline-flex items-center gap-1 self-center rounded bg-success/10 px-1.5 text-xs font-medium text-success-strong dark:bg-success/20 dark:text-success-light [&_svg]:size-3">
                      <CircleCheck aria-hidden="true" />
                      {locale.resolvedMark}
                    </span>
                  )}
                </div>
                {isEditing ? (
                  editor
                ) : (
                  <div {...bodyProps}>
                    <Content content={it.content} names={names} />
                  </div>
                )}
                {files(it)}
              </>
            )}
            {(canReply || canEdit || (onDelete && own) || (onResolve && depth === 0)) && (
              <div className="mt-1 -ml-1.5 flex flex-wrap items-center gap-1">
                {canReply && (
                  <button
                    ref={keep(`r:${k}`)}
                    type="button"
                    aria-label={count ? `${locale.replyTo(author)}, ${locale.replies(count)}` : locale.replyTo(author)}
                    aria-expanded={replyTo === it.key}
                    onClick={() => setReplyTo(replyTo === it.key ? null : it.key)}
                    {...actionsProps}
                  >
                    <Reply aria-hidden="true" />
                    {locale.reply}
                    {count > 0 && <span className="font-normal text-ink/65 dark:text-ink-dark/65">· {locale.replies(count)}</span>}
                  </button>
                )}
                {onResolve && depth === 0 && (
                  <button type="button" onClick={() => onResolve(it, !it.resolved)} {...actionsProps}>
                    <CircleCheck aria-hidden="true" />
                    {it.resolved ? locale.reopen : locale.resolve}
                  </button>
                )}
                {canEdit && !isEditing && (
                  <button ref={keep(`e:${k}`)} type="button" onClick={() => setEditing(it.key)} {...actionsProps}>
                    <Pencil aria-hidden="true" />
                    {locale.edit}
                  </button>
                )}
                {onDelete && own && (
                  <button ref={keep(`d:${k}`)} type="button" onClick={() => remove(it)} {...actionsProps}>
                    <Trash2 aria-hidden="true" />
                    {locale.delete}
                  </button>
                )}
              </div>
            )}
            {(count > 0 || replyTo === it.key) && (
              <ul {...repliesProps}>
                {it.replies?.map((r) => comment(r, depth + 1))}
                {replyTo === it.key && (
                  <li className="pt-3">
                    <Composer
                      user={currentUser}
                      names={names}
                      compact
                      autoFocus
                      initial={drafts.current.get(`r:${k}`) ?? (author && author !== me ? `@${author} ` : '')}
                      label={locale.replyLabel}
                      placeholder={locale.replyPlaceholder}
                      locale={locale}
                      maxLength={maxLength}
                      attachment={attachment}
                      onDraft={draft(`r:${k}`)}
                      onCancel={() => closeReply(it.key)}
                      onSubmit={async (text, mentions, picked) => {
                        await onSubmit?.(text, { mentions, replyTo: it.key, ...(attachment ? { files: picked } : {}) });
                        drafts.current.delete(`r:${k}`);
                        closeReply(it.key);
                      }}
                    />
                  </li>
                )}
              </ul>
            )}
          </div>
        </article>
      </li>
    );
  };

  const composer = onSubmit && (
    <div {...slot('editor', order === 'newest' ? 'mb-4' : 'mt-4')}>
      <Composer
        user={currentUser}
        names={names}
        label={locale.label}
        placeholder={placeholder ?? locale.placeholder}
        locale={locale}
        maxLength={maxLength}
        attachment={attachment}
        refocus
        onSubmit={(text, mentions, picked) => onSubmit(text, { mentions, ...(attachment ? { files: picked } : {}) })}
      />
    </div>
  );

  const filterButton = (key: CommentFilter) => (
    <button
      key={key}
      type="button"
      aria-pressed={filter === key}
      onClick={() => setFilter(key)}
      className={cx(
        'min-h-6 cursor-pointer rounded px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-primary',
        TOUCH,
        filter === key ? 'bg-surface text-ink shadow-sm dark:bg-white/15 dark:text-ink-dark' : 'text-ink/65 hover:text-ink dark:text-ink-dark/65 dark:hover:text-ink-dark'
      )}
    >
      {locale[key]}
    </button>
  );

  return (
    <div {...rest} {...slot('root', 'text-ink dark:text-ink-dark')}>
      {filterOn && (
        <div role="group" aria-label={locale.filterLabel} {...slot('filter', 'mb-3 inline-flex rounded-md bg-black/5 p-0.5 dark:bg-white/10')}>
          {(['all', 'comments', 'activity'] as const).map((key) => filterButton(key))}
        </div>
      )}
      {order === 'newest' && composer}
      {shown.length ? (
        // one line runs behind the avatars and activity dots
        <ul {...slot('list', 'relative before:absolute before:top-4 before:bottom-4 before:left-[15px] before:w-px before:bg-line dark:before:bg-line-dark')}>
          {shown.map((it) => (isActivity(it) ? activity(it) : comment(it)))}
        </ul>
      ) : (
        <div {...slot('empty', 'flex items-center gap-2 py-4 text-sm text-ink/65 dark:text-ink-dark/65 [&_svg]:size-4')}>
          <MessageSquare aria-hidden="true" />
          {filterOn && filter === 'activity' ? locale.emptyActivity : onSubmit ? locale.empty : locale.emptyReadOnly}
        </div>
      )}
      {order !== 'newest' && composer}
      <div role="status" className="sr-only">
        {news}
      </div>
    </div>
  );
}
