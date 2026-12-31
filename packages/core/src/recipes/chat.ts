/*
 * Chat and Conversations look, shared by every framework layer: CHAT_PARTS / CONVERSATIONS_PARTS hold the
 * fixed classes of the parts, the functions the classes that depend on state (your own message, the last
 * of a run, an active row). The React components and the <eui-chat> / <eui-conversations> elements both
 * draw from this, so they look the same.
 */
import { cx } from '../cx.ts';

const MUTED = 'text-ink/65 dark:text-ink-dark/75';
const ICON_BUTTON = `flex shrink-0 cursor-pointer items-center justify-center rounded ${MUTED} hover:bg-black/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-ink-dark`;

/** Fixed classes of the Chat parts. */
export const CHAT_PARTS = {
  root: 'relative flex min-h-0 flex-col overflow-hidden rounded-lg border border-line bg-surface text-ink dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
  header: 'flex shrink-0 items-center gap-3 border-b border-line px-4 py-2.5 dark:border-line-dark',
  headerText: 'min-w-0 flex-1',
  title: 'truncate text-sm font-semibold',
  description: `truncate text-xs ${MUTED}`,
  extra: 'flex shrink-0 items-center gap-1',
  // `relative`: the list is the offsetParent of its rows, so the unread line's offsetTop is measured inside it
  list: 'relative min-h-0 flex-1 overflow-y-auto px-3 py-3 outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:ring-inset',
  more: 'mb-2 flex justify-center',
  day: 'my-2 flex justify-center',
  dayPill: `rounded-full border border-line bg-surface px-2.5 py-0.5 text-xs font-medium shadow-sm dark:border-line-dark dark:bg-surface-dark dark:shadow-none ${MUTED}`,
  unread:
    'my-3 flex items-center gap-3 text-xs font-semibold text-primary before:h-px before:flex-1 before:bg-primary/40 after:h-px after:flex-1 after:bg-primary/40 dark:text-primary-light',
  system: `my-2 text-center text-xs ${MUTED}`,
  avatarBox: 'w-8 shrink-0',
  avatar: 'shrink-0',
  author: `mb-0.5 px-1 text-xs font-semibold ${MUTED}`,
  meta: 'float-right mt-1.5 ml-3 inline-flex translate-y-0.5 items-center gap-1 text-[11px] leading-none whitespace-nowrap [&_svg]:size-3.5',
  // always visible (a phone has no hover); a 44 px target on touch screens
  actions: `flex size-7 shrink-0 cursor-pointer items-center justify-center self-center rounded-full transition-colors pointer-coarse:size-11 hover:bg-black/5 hover:text-ink dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-4 ${MUTED}`,
  failed: 'mt-1 inline-flex items-center gap-1 text-xs text-danger dark:text-danger-light [&_svg]:size-3.5',
  retry: 'cursor-pointer font-semibold underline-offset-2 hover:underline',
  moreError: 'flex flex-wrap items-center justify-center gap-x-1 text-xs text-danger dark:text-danger-light [&_svg]:size-3.5',
  skeleton: 'flex flex-col gap-3 py-1',
  skeletonBubble: 'h-9 animate-pulse rounded-2xl bg-black/[0.06] motion-reduce:animate-none dark:bg-white/10',
  files: 'mt-1 flex flex-col gap-1.5',
  thumbBox: 'block',
  thumb: 'block max-h-56 w-full max-w-64 rounded-lg object-cover',
  fileName: 'block truncate text-sm font-medium',
  fileText: 'min-w-0',
  typing: `mt-1 flex items-center gap-2 px-1 text-xs ${MUTED}`,
  typingDots: 'inline-flex gap-0.5 rounded-full bg-black/[0.05] px-2 py-1.5 dark:bg-white/10',
  typingDot: 'size-1.5 animate-bounce rounded-full bg-current motion-reduce:animate-none',
  empty: `flex h-full flex-col items-center justify-center gap-2 py-8 text-center text-sm [&_svg]:size-8 [&_svg]:opacity-60 ${MUTED}`,
  // no height of its own: keeps the jump button just above the composer, however tall that grows
  jumpBox: 'relative h-0 shrink-0',
  editor: 'shrink-0 border-t border-line p-2 dark:border-line-dark',
  sendError: 'mb-2 flex items-start gap-1.5 px-1 text-xs text-danger dark:text-danger-light [&_svg]:mt-px [&_svg]:size-3.5 [&_svg]:shrink-0',
  hint: `mt-1 hidden px-1 text-[11px] sm:block ${MUTED}`,
  stopIcon: 'block size-3 rounded-[2px] bg-current',
  replyPreview: 'mb-2 flex items-start gap-2 rounded-md border-l-[3px] border-primary bg-black/[0.04] py-1 pr-1 pl-2 text-xs dark:bg-white/5',
  replyWho: 'block font-semibold text-primary dark:text-primary-light',
  replyText: `line-clamp-1 ${MUTED}`,
  replyCancel: `${ICON_BUTTON} size-6 [&_svg]:size-3.5`,
  picked: 'mb-2 flex flex-wrap gap-1.5',
  pickedFile: 'flex max-w-full items-center gap-1.5 rounded-md border border-line bg-page py-0.5 pr-0.5 pl-2 text-xs dark:border-line-dark dark:bg-page-dark',
  pickedIcon: `size-3.5 shrink-0 ${MUTED}`,
  pickedName: 'truncate',
  pickedSize: `shrink-0 ${MUTED}`,
  pickedError: 'shrink-0 font-medium text-danger dark:text-danger-light',
  pickedRemove: `${ICON_BUTTON} size-6 [&_svg]:size-3.5`,
  row: 'flex items-end gap-1.5',
  attach: `flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors hover:bg-black/5 hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-white/10 dark:hover:text-ink-dark [&_svg]:size-[1.1rem] ${MUTED}`,
  textarea:
    'block min-h-9 min-w-0 flex-1 resize-none rounded-md border border-line bg-surface px-3 py-[7px] text-sm leading-5 outline-none transition-[border-color,box-shadow] placeholder:text-ink/65 focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:bg-page dark:border-line-dark dark:bg-surface-dark dark:placeholder:text-ink-dark/65 dark:disabled:bg-page-dark',
} as const;

/** A message row: own messages on the right; a run's last message keeps more space under it. */
export const chatMessageClass = ({ mine, last }: { mine: boolean; last: boolean }): string =>
  cx('group/msg flex items-end gap-2', mine ? 'flex-row-reverse pl-10' : 'pr-10', last ? 'mb-3' : 'mb-1.5');

/** The column holding the name, the bubble and the failed line. */
export const chatColumnClass = (mine: boolean): string => cx('flex min-w-0 flex-col', mine ? 'items-end' : 'items-start');

/** The line holding the bubble and its Reply button. */
export const chatBubbleLineClass = (mine: boolean): string => cx('flex max-w-full items-center gap-1', mine && 'flex-row-reverse');

/** A message bubble. `flash` lights it up after a jump from a quote. */
export const chatBubbleClass = ({ mine, last, flash = false, failed = false }: { mine: boolean; last: boolean; flash?: boolean; failed?: boolean }): string =>
  cx(
    'relative max-w-full min-w-0 rounded-2xl px-3 py-1.5 text-sm leading-relaxed break-words whitespace-pre-wrap transition-shadow',
    mine ? 'bg-primary text-white' : 'bg-black/[0.05] text-ink dark:bg-white/10 dark:text-ink-dark',
    last && (mine ? 'rounded-br-md' : 'rounded-bl-md'),
    flash && 'ring-2 ring-warning ring-offset-2 ring-offset-surface dark:ring-offset-surface-dark',
    // a failed message keeps its full colours (readable text) and gets a danger outline; the line under it says why
    failed && !flash && 'ring-2 ring-danger ring-offset-1 ring-offset-surface dark:ring-danger-light dark:ring-offset-surface-dark'
  );

/** A picked file in the composer: a danger border when it cannot be sent (too large, wrong type). */
export const chatPickedFileClass = (invalid: boolean): string =>
  cx(CHAT_PARTS.pickedFile, invalid && 'border-danger dark:border-danger-light');

/** A link in a message text. */
export const chatLinkClass = (mine: boolean): string =>
  cx('underline underline-offset-2 break-all', mine ? 'text-white decoration-white/60' : 'text-primary-strong decoration-primary/40 dark:text-primary-light');

/** The clock time inside a bubble. */
export const chatTimeClass = (mine: boolean): string => (mine ? 'text-white' : MUTED);

/** A delivery tick, full white on the bubble; read differs by its icon (an eye), not by colour. */
export const chatStatusClass = (_read?: boolean): string => 'inline-flex text-white';

/** The quote of the message answered, above the text. */
export const chatQuoteClass = (mine: boolean): string =>
  cx(
    'mb-1 block w-full cursor-pointer rounded-md border-l-[3px] px-2 py-1 text-left text-xs',
    mine ? 'border-white/70 bg-white/15 hover:bg-white/20' : 'border-primary bg-black/[0.04] hover:bg-black/[0.07] dark:bg-black/25 dark:hover:bg-black/35'
  );
export const chatQuoteWhoClass = (mine: boolean): string => cx('block font-semibold', mine ? 'text-white' : 'text-primary-strong dark:text-primary-light');
export const chatQuoteTextClass = (mine: boolean): string => cx('line-clamp-2', mine ? 'text-white/85' : MUTED);

/** A file chip in a bubble (a link when it has a url). */
export const chatFileClass = ({ mine, link }: { mine: boolean; link: boolean }): string =>
  cx(
    'flex max-w-64 items-center gap-2 rounded-lg p-1.5 pr-3',
    mine ? 'bg-black/10' : 'bg-black/[0.04] dark:bg-white/5',
    link && 'transition-colors',
    link && (mine ? 'hover:bg-black/20' : 'hover:bg-black/[0.08] dark:hover:bg-white/10')
  );
export const chatFileIconClass = (mine: boolean): string =>
  cx('flex size-8 shrink-0 items-center justify-center rounded-md [&_svg]:size-4', mine ? 'bg-white/15' : 'bg-primary/10 text-primary dark:bg-primary/20 dark:text-primary-light');
export const chatFileSizeClass = (mine: boolean): string => cx('block text-xs', mine ? 'text-white' : MUTED);

/** The "new messages" button, above the composer when there is one. */
export const chatJumpClass = (_withEditor?: boolean): string =>
  cx(
    'absolute left-1/2 z-[3] inline-flex -translate-x-1/2 cursor-pointer items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-white shadow-lg transition-colors hover:bg-primary-strong [&_svg]:size-3.5',
    'bottom-3'
  );

/** Fixed classes of the Conversations parts. */
export const CONVERSATIONS_PARTS = {
  root: 'flex min-h-0 flex-col text-ink dark:text-ink-dark',
  header: 'flex shrink-0 items-center gap-2 px-2.5 pt-1 pb-2',
  headerTitle: 'min-w-0 flex-1 truncate text-base font-semibold',
  search: 'relative mx-1 mb-2 shrink-0',
  searchIcon: `pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 ${MUTED}`,
  searchInput:
    'block h-9 w-full pointer-coarse:h-11 rounded-md border border-line bg-page pr-3 pl-8 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-ink/65 focus:border-primary focus:bg-surface focus:ring-2 focus:ring-primary/20 dark:border-line-dark dark:bg-page-dark dark:placeholder:text-ink-dark/65 dark:focus:bg-surface-dark',
  list: 'min-h-0 flex-1 space-y-0.5 overflow-y-auto px-1',
  // one list entry: the row button and, beside it (not inside), the "more" button
  row: 'relative',
  face: 'relative shrink-0',
  avatar: 'shrink-0',
  online: 'absolute right-0 bottom-0 size-3 rounded-full bg-success ring-2 ring-surface dark:ring-surface-dark',
  body: 'flex min-w-0 flex-1 flex-col gap-0.5',
  line: 'flex items-baseline gap-2',
  line2: 'flex items-center gap-2',
  description: `min-w-0 flex-1 truncate text-xs ${MUTED}`,
  marks: `flex shrink-0 items-center gap-1 [&_svg]:size-3.5 ${MUTED}`,
  empty: `flex flex-col items-center gap-2 px-4 py-8 text-center text-sm [&_svg]:size-7 [&_svg]:opacity-60 ${MUTED}`,
  // the "more" button of a row, always visible, at the right edge of the row
  moreWrap: 'absolute top-1/2 right-1 -translate-y-1/2',
  more: `size-8 outline-none focus-visible:ring-2 focus-visible:ring-primary dark:focus-visible:ring-primary-light [&_svg]:size-4 ${ICON_BUTTON}`,
  // a text button inside the empty, error and undo boxes
  link: 'cursor-pointer rounded px-1.5 py-0.5 text-sm font-medium text-primary-strong underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary dark:text-primary-light',
  // the "deleted - Undo" bar under the list
  undo: 'mx-1 mt-2 flex shrink-0 items-center gap-2 rounded-lg bg-ink px-3 py-2 text-sm text-white dark:bg-surface-dark dark:ring-1 dark:ring-line-dark',
  undoText: 'min-w-0 flex-1 truncate',
  undoButton:
    'shrink-0 cursor-pointer rounded px-2 py-1 text-sm font-semibold text-primary-light outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white',
  error: 'mx-1 mb-2 flex shrink-0 flex-col items-center gap-2 rounded-lg border border-danger/40 bg-danger/5 px-4 py-4 text-center text-sm text-danger-strong dark:text-danger-light',
  // the rows drawn while the first page loads
  skeleton: 'min-h-0 flex-1 space-y-0.5 px-1',
  skeletonRow: 'flex items-center gap-3 px-2.5 py-2',
  skeletonFace: 'size-10 shrink-0 animate-pulse rounded-full bg-black/10 dark:bg-white/10',
  skeletonLine: 'h-3 animate-pulse rounded bg-black/10 dark:bg-white/10',
} as const;

/**
 * A conversation row (a button). The open row has a bar at its left edge (not only a tint) and a solid
 * focus ring; `withMore` leaves room for the "more" button at the right.
 */
export const conversationItemClass = (active: boolean, withMore = false): string =>
  cx(
    'relative flex w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset dark:focus-visible:ring-primary-light disabled:cursor-not-allowed disabled:text-ink/65 disabled:[&>:first-child]:opacity-50 dark:disabled:text-ink-dark/65',
    withMore && 'pr-11',
    active
      ? 'bg-primary/10 before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-primary dark:bg-primary/20 dark:before:bg-primary-light'
      : 'hover:bg-black/[0.04] dark:hover:bg-white/5'
  );

/** The title of a row: bold while it has unread messages or is open; long names wrap onto a second line. */
export const conversationTitleClass = (unread: boolean, active = false): string =>
  cx('line-clamp-2 min-w-0 flex-1 text-sm break-words', unread || active ? 'font-semibold' : 'font-medium');

/** The time of a row: colored while it has unread messages that are not muted. */
export const conversationTimeClass = (highlight: boolean): string => cx('shrink-0 text-[11px]', highlight ? 'font-semibold text-primary-strong dark:text-primary-light' : MUTED);

/** The unread counter: grey when muted. */
export const conversationCountClass = (muted: boolean): string =>
  cx(
    'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] leading-none font-semibold tabular-nums',
    muted ? 'bg-black/15 text-ink dark:bg-white/20 dark:text-ink-dark' : 'bg-primary text-white'
  );
