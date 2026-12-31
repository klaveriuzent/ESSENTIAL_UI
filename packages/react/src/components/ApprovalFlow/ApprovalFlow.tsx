import { Check, Clock, MinusCircle, RotateCcw, Users, X } from '../../lib/icons.tsx';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { formatDuration, fullTime, toDate } from '@klaveriuzent/essential-ui-core/time.js';
import { currentStepIndex, formatApprovalTime, groupApprovalSteps } from '@klaveriuzent/essential-ui-core/ApprovalFlow/approvalFlow.js';
import type { ApprovalFlowGroup } from '@klaveriuzent/essential-ui-core/ApprovalFlow/approvalFlow.js';
import type { DateInput } from '@klaveriuzent/essential-ui-core/time.js';
import { useNow } from '../../lib/useNow.ts';
import Avatar, { initialsOf } from '../Avatar/Avatar.tsx';
import Tag from '../Tag/Tag.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { useIcons } from '../ConfigProvider/icons.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { CSSProperties, HTMLAttributes, Key, ReactNode } from 'react';

/** Parts of an ApprovalFlow (classNames / styles keys; data-slot="approval-flow-<part>"). */
export type ApprovalFlowPart =
  | 'root'
  | 'step'
  | 'connector'
  | 'avatar'
  | 'badge'
  | 'title'
  | 'position'
  | 'mode'
  | 'members'
  | 'member'
  | 'time'
  | 'waiting'
  | 'name'
  | 'description'
  | 'status'
  | 'note'
  | 'empty';

/** The built-in decisions of a level. */
export type ApprovalStatus = 'approved' | 'rejected' | 'revision' | 'pending' | 'waiting' | 'skipped' | 'stopped';

/** Who decides at one level. */
export interface ApprovalApprover {
  /** Name; also the source of the initials and the avatar gradient */
  name: string;
  /** Image URL; without it: initials on a gradient */
  avatar?: string;
  /** Extra line after the name, e.g. the position */
  description?: ReactNode;
  /** The person this approver decides for (a delegate): "Sari Dewi on behalf of Budi Santoso" */
  onBehalfOf?: string;
}

/** One level of the approval chain. */
export interface ApprovalItem {
  /** React key of the level; the index when left out */
  key?: Key;
  /** Level name, e.g. "Department head" */
  title?: ReactNode;
  /** Who decides; avatar = image URL (otherwise initials on a gradient) */
  approver?: ApprovalApprover;
  /** The decision (or an own status from statusMap). Left out: levels before the first undecided one count as approved, that one as pending, the rest as waiting (stopped after a rejection) */
  status?: ApprovalStatus | (string & {});
  /** When it was decided: a Date or ISO string is formatted in the locale language; other values show as they are */
  time?: ReactNode | Date;
  /** The approver's note */
  comment?: ReactNode;
  /** Since when a pending level waits; shows "waiting 3d" */
  waitingSince?: DateInput;
  /** Step number; neighbouring levels with the same step and parallel: true show as one step */
  step?: number;
  /** Decided together with the other levels of the same step */
  parallel?: boolean;
  /** For a parallel step: 'all' must approve (default) or 'any' one is enough */
  mode?: 'all' | 'any';
}

/** A level as stepRender gets it: its status is always worked out. */
export type ApprovalStep<T extends ApprovalItem = ApprovalItem> = T & { status: string };

/** What stepRender gets besides the level. */
export interface ApprovalStepInfo {
  /** Place of the level in items, from 0 */
  index: number;
  /** The worked-out status */
  status: string;
  /** Label of the status */
  label: ReactNode;
  /** Tag color of the status */
  color: string;
  /** The last level */
  last: boolean;
  /** The built-in avatar (with its status badge), to reuse */
  avatar: ReactNode;
  /** The built-in status Tag, to reuse */
  statusTag: ReactNode;
  /** Number of the step this level belongs to, from 1 */
  stepNumber: number;
  /** Number of steps */
  stepCount: number;
  /** The level is one of several parallel approvers of its step */
  parallel: boolean;
  /** The step is the one waiting for a decision now */
  current: boolean;
}

/** Look of one status in statusMap. */
export interface ApprovalStatusConfig {
  /** Label of the status */
  label?: ReactNode;
  /** A Tag color or CSS color (also the avatar badge background) */
  color?: string;
  /** The icon on the avatar badge */
  icon?: ReactNode;
  /** The line after a level with this status turns green */
  done?: boolean;
}

export interface ApprovalFlowProps<T extends ApprovalItem = ApprovalItem>
  extends Omit<HTMLAttributes<HTMLOListElement>, 'className' | 'style' | 'children'>,
    PartProps<ApprovalFlowPart> {
  /** Approval levels. @default [] */
  items?: T[];
  /** Layout direction. horizontal turns vertical on narrow screens (below sm). @default 'vertical' */
  orientation?: 'vertical' | 'horizontal';
  /** Status labels and other texts */
  locale?: ComponentLocaleProp<'ApprovalFlow'>;
  /** Rename, recolor or change the icon of a status, or add your own. color: a Tag color or CSS color; icon: the icon on the avatar badge; done: the line after it turns green */
  statusMap?: Record<string, ApprovalStatusConfig>;
  /** Draw the content of one level yourself; statuses are still worked out and the connecting line stays. info holds the built-in avatar and statusTag to reuse */
  stepRender?: { render(step: ApprovalStep<T>, info: ApprovalStepInfo): ReactNode }['render'];
  /** Shown instead of the list when items is empty; default: a short text with the next step */
  empty?: ReactNode;
}

/** Look of a built-in status. */
interface StatusLook {
  badge: string | null;
  icon: keyof typeof ICONS | null;
  tag: string;
  label: string;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Check, Clock, MinusCircle, RotateCcw, Users, X };

const DEFAULT_LOCALE: ComponentLocale<'ApprovalFlow'> = {
  approved: 'Approved',
  rejected: 'Rejected',
  revision: 'Revision requested',
  pending: 'Waiting for approval',
  waiting: 'Not their turn yet',
  skipped: 'Skipped',
  stopped: 'Stopped',
  all: 'All must approve',
  any: 'One approval is enough',
  position: (n, total) => `Step ${n} of ${total}`,
  onBehalfOf: (name) => `on behalf of ${name}`,
  waitingFor: (d) => `waiting ${d}`,
  units: { d: 'd', h: 'h', m: 'm', s: 's' },
  empty: 'No approval flow for this document yet',
  emptyHint: 'The approvers show up once the document is submitted.',
  lang: 'en',
};

/** Per status: badge color + icon (built-in name) on the avatar, Tag color, and the default label. */
const STATUS: Record<ApprovalStatus, StatusLook> = {
  approved: { badge: 'bg-success text-white', icon: 'Check', tag: 'success', label: 'Approved' },
  rejected: { badge: 'bg-danger text-white', icon: 'X', tag: 'error', label: 'Rejected' },
  revision: { badge: 'bg-warning text-ink', icon: 'RotateCcw', tag: 'warning', label: 'Revision requested' },
  pending: { badge: 'bg-primary text-white', icon: 'Clock', tag: 'processing', label: 'Waiting for approval' },
  waiting: { badge: null, icon: null, tag: 'default', label: 'Not their turn yet' },
  skipped: { badge: 'bg-secondary text-white', icon: 'MinusCircle', tag: 'default', label: 'Skipped' },
  stopped: { badge: null, icon: null, tag: 'default', label: 'Stopped' },
};
/** The built-in looks by status name (an own status has none). */
const STATUS_BY_NAME: Partial<Record<string, StatusLook>> = STATUS;
const THEME = ['primary', 'secondary', 'success', 'danger', 'warning', 'info'];
const MUTED = 'text-xs text-ink/65 dark:text-ink-dark/65';

/**
 * The chain of approvers of a document (supervisor -> manager -> director ...) with each one's
 * decision, time and note. (Combines Avatar, Tag and a timeline.)
 *
 * @param {{key?, title, approver: {name, avatar?, description?, onBehalfOf?}, status?, time?, comment?, waitingSince?, step?, parallel?, mode?}[]} items
 *        title:    the level, e.g. 'Department head'
 *        approver: who decides; avatar is an image URL (initials with a gradient otherwise); onBehalfOf: the person delegated for
 *        status:   'approved' | 'rejected' | 'revision' | 'pending' | 'waiting' | 'skipped' | 'stopped' (or your own, see statusMap).
 *                  Left out: levels before the first undecided one count as approved, that one as
 *                  pending, and the rest as waiting (stopped after a rejection)
 *        time:     when it was decided (a Date / ISO string is formatted); comment: the approver's note
 *        waitingSince: since when a pending level waits
 *        step / parallel / mode: neighbouring levels with the same step and parallel: true form one step
 *                  ('all' must approve or 'any' one is enough), as resolveApprovalMatrix() returns them
 * @param {'vertical'|'horizontal'} orientation   horizontal turns vertical below the sm breakpoint
 * @param {{ [status]: { label?, color?, icon?, done? } }} statusMap   rename / recolor statuses or add your own:
 *        color is a Tag color or CSS color, icon a node on the avatar badge, done: the line after it turns green
 * @param {(step, info) => ReactNode} stepRender   own content of a step; info: { index, status, label, color, last,
 *        avatar, statusTag, stepNumber, stepCount, parallel, current } (avatar / statusTag are the built-in nodes, to reuse)
 * @param {ReactNode} empty   shown when items is empty
 * @param {object} locale   status labels and texts
 * @param {object} classNames / styles   class / style per part: root, step, connector, avatar, badge, title, position, mode,
 *        members, member, time, waiting, name, description, status, note, empty (parts carry data-slot="approval-flow-<part>")
 * Defaults for every ApprovalFlow can come from <ConfigProvider components={{ ApprovalFlow: {...} }}>.
 */
export default function ApprovalFlow<T extends ApprovalItem = ApprovalItem>(props: ApprovalFlowProps<T>) {
  const {
    items = [],
    orientation = 'vertical',
    statusMap,
    stepRender,
    empty,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest
  } = useComponentProps('ApprovalFlow', props);
  const slot = slots('approval-flow', { className, style, classNames, styles });
  const locale = useComponentLocale('ApprovalFlow', DEFAULT_LOCALE, localeProp);
  const icons = useIcons(ICONS);
  const groups: Array<ApprovalFlowGroup<T>> = groupApprovalSteps(items);
  const current = currentStepIndex(groups);
  const stepCount = groups.length;
  const horizontal = orientation === 'horizontal';
  // refreshed each minute only while some level shows how long it waits
  const now = useNow(60000, items.some((it) => it?.waitingSince !== undefined && it?.waitingSince !== null));

  if (!stepCount) {
    return (
      <div {...(rest as HTMLAttributes<HTMLDivElement>)} {...slot('root', 'text-sm text-ink dark:text-ink-dark')}>
        {empty !== undefined ? (
          empty
        ) : (
          <div {...slot('empty', 'rounded-md bg-page px-3 py-2 dark:bg-white/5')}>
            <div className="font-medium">{locale.empty}</div>
            <div className="text-ink/65 dark:text-ink-dark/65">{locale.emptyHint}</div>
          </div>
        )}
      </div>
    );
  }

  const labels: Partial<Record<string, unknown>> = locale;
  const own = (s: string): ApprovalStatusConfig | undefined => statusMap?.[s];
  const localeLabel = (s: string): string | undefined => {
    const v = s in STATUS ? labels[s] : undefined;
    return typeof v === 'string' ? v : undefined;
  };
  const label = (s: string): ReactNode => own(s)?.label ?? localeLabel(s) ?? STATUS_BY_NAME[s]?.label ?? s;
  const tagColor = (s: string): string => own(s)?.color ?? (STATUS_BY_NAME[s] ?? STATUS.waiting).tag;
  const done = (s: string): boolean => own(s)?.done ?? (s === 'approved' || s === 'skipped');
  const dim = (s: string): boolean => s === 'waiting' || s === 'stopped';

  const badgeOf = (status: string) => {
    const st = STATUS_BY_NAME[status] ?? STATUS.waiting;
    const custom = own(status);
    const Icon = st.icon && icons[st.icon];
    const iconNode = custom?.icon ?? (Icon ? <Icon className="size-2.5" strokeWidth={3} /> : null);
    if (!iconNode) return null;
    // own color: theme name or CSS color as the badge background
    const badgeStyle: CSSProperties | undefined = custom?.color ? { background: THEME.includes(custom.color) ? `var(--color-${custom.color})` : custom.color, color: '#fff' } : undefined;
    return (
      <span
        aria-hidden="true"
        {...slot(
          'badge',
          cx(
            'absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full ring-2 ring-surface dark:ring-surface-dark [&_svg]:size-2.5',
            !custom?.color && (st.badge ?? 'bg-secondary text-white')
          ),
          badgeStyle
        )}
      >
        {iconNode}
      </span>
    );
  };

  const avatarOf = (item: ApprovalStep<T>) => {
    const name = item.approver?.name ?? '';
    return (
      // self-start: in a row with a long note the wrapper must not stretch, or the badge slides down
      <span {...slot('avatar', 'relative inline-flex shrink-0 self-start')}>
        {/* decorative: the name stands next to it as text */}
        <Avatar aria-hidden="true" src={item.approver?.avatar} variant="gradient" seed={name} className={cx(dim(item.status) && 'grayscale') /* no opacity: the initials stay readable */}>
          {initialsOf(name)}
        </Avatar>
        {badgeOf(item.status)}
      </span>
    );
  };

  // the mark of a step with several approvers: a people icon with the step's status badge
  const groupMark = (g: ApprovalFlowGroup<T>) => (
    <span {...slot('avatar', 'relative inline-flex shrink-0 self-start')}>
      <span
        aria-hidden="true"
        className="flex size-8 items-center justify-center rounded-full bg-page text-ink/65 dark:bg-white/10 dark:text-ink-dark/65 [&_svg]:size-4"
      >
        <icons.Users />
      </span>
      {badgeOf(g.status)}
    </span>
  );

  const statusTag = (item: { status: string }) => (
    <Tag variant="dot" color={tagColor(item.status)} className={slot.cls('status')} style={slot.sty('status')}>
      {label(item.status)}
    </Tag>
  );

  const timeOf = (item: ApprovalStep<T>, cls: string) => {
    if (!item.time) return null;
    const f = formatApprovalTime(item.time, locale.lang, now);
    if (f) {
      return (
        <time dateTime={f.dateTime} {...slot('time', cls)}>
          {f.text}
        </time>
      );
    }
    // an invalid Date can't be shown
    if (item.time instanceof Date) return null;
    return <span {...slot('time', cls)}>{item.time as ReactNode}</span>;
  };

  const waitingOf = (item: ApprovalStep<T>, cls: string) => {
    if (item.status !== 'pending' || item.waitingSince === undefined || item.waitingSince === null || item.waitingSince === '') return null;
    const since = toDate(item.waitingSince);
    if (Number.isNaN(+since)) return null;
    return (
      <time dateTime={since.toISOString()} title={fullTime(since, locale.lang)} {...slot('waiting', cls)}>
        {locale.waitingFor(formatDuration(Math.max(0, now - +since), locale.units))}
      </time>
    );
  };

  const nameOf = (item: ApprovalStep<T>, cls: string) => (
    <span {...slot('name', cls)}>
      {item.approver?.name}
      {item.approver?.onBehalfOf && <span className="font-normal text-ink/65 dark:text-ink-dark/65"> {locale.onBehalfOf(item.approver.onBehalfOf)}</span>}
    </span>
  );

  const noteOf = (item: ApprovalStep<T>) =>
    item.comment ? (
      horizontal ? (
        // shown in full (no clamp): a reason for a rejection or revision must be readable without hover
        <div {...slot('note', 'mt-1 text-xs text-ink/65 italic sm:mx-auto sm:max-w-48 dark:text-ink-dark/65')}>“{item.comment}”</div>
      ) : (
        <div {...slot('note', 'mt-1.5 rounded-md bg-page px-3 py-2 text-ink/75 dark:bg-white/5 dark:text-ink-dark/75')}>{item.comment}</div>
      )
    ) : null;

  // visible step number and, for screen readers, "Step 2 of 4"
  const positionOf = (gi: number) => (
    <span {...slot('position', 'tabular-nums')}>
      <span aria-hidden="true">{gi + 1}. </span>
      <span className="sr-only">{locale.position(gi + 1, stepCount)}: </span>
    </span>
  );

  const modeOf = (g: ApprovalFlowGroup<T>) => g.mode && <div {...slot('mode', MUTED)}>{locale[g.mode]}</div>;

  const ownStep = (item: ApprovalStep<T>, i: number, gi: number, g: ApprovalFlowGroup<T>) =>
    stepRender?.(item, {
      index: i,
      status: item.status,
      label: label(item.status),
      color: tagColor(item.status),
      last: i === items.length - 1,
      avatar: avatarOf(item),
      statusTag: statusTag(item),
      stepNumber: gi + 1,
      stepCount,
      parallel: g.parallel,
      current: gi === current,
    });

  const ownSteps = (g: ApprovalFlowGroup<T>, gi: number) => (
    <>
      <span className="sr-only">{locale.position(gi + 1, stepCount)}: </span>
      {g.parallel ? (
        <div className="flex min-w-0 flex-1 flex-col gap-2">{g.members.map((m, k) => ownStep(m, g.first + k, gi, g))}</div>
      ) : (
        ownStep(g.members[0], g.first, gi, g)
      )}
    </>
  );

  const titleCls = 'text-xs font-medium tracking-wide text-ink/65 uppercase dark:text-ink-dark/65';

  // the approvers of a parallel step, without connecting lines between them
  const members = (g: ApprovalFlowGroup<T>) => (
    <ul {...slot('members', horizontal ? 'mt-1 space-y-2' : 'mt-1.5 space-y-3')}>
      {g.members.map((m, k) => (
        <li key={m.key ?? g.first + k} {...slot('member', horizontal ? '' : 'flex gap-3')}>
          {!horizontal && avatarOf(m)}
          <div className="min-w-0 flex-1">
            <div className={cx('flex flex-wrap items-center gap-x-2', horizontal && 'sm:justify-center')}>
              {nameOf(m, 'font-medium')}
              {m.approver?.description && <span {...slot('description', horizontal ? 'w-full text-xs text-ink/65 dark:text-ink-dark/65' : 'text-ink/65 dark:text-ink-dark/65')}>{horizontal ? m.approver.description : <>· {m.approver.description}</>}</span>}
              {statusTag(m)}
            </div>
            {timeOf(m, cx(MUTED, 'block tabular-nums'))}
            {waitingOf(m, cx(MUTED, 'block'))}
            {noteOf(m)}
          </div>
        </li>
      ))}
    </ul>
  );

  const connector = (g: ApprovalFlowGroup<T>) => {
    const color = done(g.status) ? 'bg-success' : 'bg-line dark:bg-line-dark';
    return (
      <span
        aria-hidden="true"
        {...slot(
          'connector',
          horizontal
            ? cx(
                'absolute top-10 bottom-1 left-4 w-0.5 -translate-x-1/2 rounded-full sm:top-4 sm:right-[calc(-50%+24px)] sm:bottom-auto sm:left-[calc(50%+24px)] sm:h-0.5 sm:w-auto sm:translate-x-0',
                color
              )
            : cx('absolute top-10 bottom-1 left-4 w-0.5 -translate-x-1/2 rounded-full', color)
        )}
      />
    );
  };

  return (
    <ol
      {...rest}
      {...slot('root', horizontal ? 'flex flex-col pb-1 text-sm text-ink sm:flex-row sm:overflow-x-auto sm:[scrollbar-width:thin] dark:text-ink-dark' : 'text-sm text-ink dark:text-ink-dark')}
    >
      {groups.map((g, gi) => {
        const last = gi === stepCount - 1;
        const first = g.members[0];
        const key = first.key ?? g.first;
        const ariaCurrent = gi === current ? ('step' as const) : undefined;
        if (horizontal) {
          return (
            <li
              key={key}
              aria-current={ariaCurrent}
              {...slot('step', cx('relative flex gap-3 sm:block sm:min-w-40 sm:flex-1 sm:px-2 sm:pb-0 sm:text-center', !last && 'pb-5'))}
            >
              {!last && connector(g)}
              {stepRender ? (
                ownSteps(g, gi)
              ) : (
                <>
                  <div className="flex shrink-0 sm:justify-center">{g.parallel ? groupMark(g) : avatarOf(first)}</div>
                  <div className="min-w-0 flex-1 sm:mt-2">
                    <div {...slot('title', titleCls)}>
                      {positionOf(gi)}
                      {first.title}
                    </div>
                    {modeOf(g)}
                    {g.parallel ? (
                      members(g)
                    ) : (
                      <>
                        <div>{nameOf(first, 'font-medium')}</div>
                        {first.approver?.description && <div {...slot('description', MUTED)}>{first.approver.description}</div>}
                        <div className="mt-0.5">{statusTag(first)}</div>
                        {timeOf(first, cx(MUTED, 'block tabular-nums'))}
                        {waitingOf(first, cx(MUTED, 'block'))}
                        {noteOf(first)}
                      </>
                    )}
                  </div>
                </>
              )}
            </li>
          );
        }
        return (
          <li key={key} aria-current={ariaCurrent} {...slot('step', cx('relative flex gap-3', !last && 'pb-5'))}>
            {!last && connector(g)}
            {stepRender ? (
              ownSteps(g, gi)
            ) : (
              <>
                {g.parallel ? groupMark(g) : avatarOf(first)}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span {...slot('title', titleCls)}>
                      {positionOf(gi)}
                      {first.title}
                    </span>
                    {!g.parallel && timeOf(first, cx(MUTED, 'tabular-nums'))}
                  </div>
                  {modeOf(g)}
                  {g.parallel ? (
                    members(g)
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-x-2">
                        {nameOf(first, 'font-medium')}
                        {first.approver?.description && <span {...slot('description', 'text-ink/65 dark:text-ink-dark/65')}>· {first.approver.description}</span>}
                        {statusTag(first)}
                      </div>
                      {waitingOf(first, cx(MUTED, 'block'))}
                      {noteOf(first)}
                    </>
                  )}
                </div>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}
