import { useEffect, useId, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { ChevronDown, ChevronLeft, Loader2, createIcon } from '../../lib/icons.tsx';
import { useNarrow } from '../../lib/useNarrow.ts';
import { failureText } from '@klaveriuzent/essential-ui-core/Modal/dialog.js';
import { useIcons } from '../ConfigProvider/icons.ts';
import Button from '../Button/Button.tsx';
import Dropdown from '../Dropdown/Dropdown.tsx';
import Modal from '../Modal/Modal.tsx';
import Tag from '../Tag/Tag.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { splitActions } from '@klaveriuzent/essential-ui-core/DocumentHeader/headerUtils.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ButtonType } from '../Button/Button.tsx';
import type { DropdownMenuClickInfo } from '../Dropdown/Dropdown.tsx';
import type { TagColor } from '../Tag/Tag.tsx';
import type { HTMLAttributes, Key, ReactNode, RefObject } from 'react';
import type { HeaderAction } from '@klaveriuzent/essential-ui-core/DocumentHeader/headerUtils.js';

/** Parts of a DocumentHeader (classNames / styles keys; data-slot="document-header-<part>"). */
export type DocumentHeaderPart =
  | 'root'
  | 'breadcrumb'
  | 'back'
  | 'type'
  | 'number'
  | 'status'
  | 'title'
  | 'actions'
  | 'meta'
  | 'meta-item'
  | 'meta-label'
  | 'meta-value'
  | 'body';

/** A status shown as a Tag: its text and Tag color. */
export interface DocumentHeaderStatus {
  /** Status text */
  label: ReactNode;
  /** Tag color preset or CSS color. @default 'default' */
  color?: TagColor;
}

/** A key fact under the title. */
export interface DocumentHeaderMetaItem {
  /** Unique key (default the position) */
  key?: Key;
  /** Fact name, e.g. "Vendor" */
  label: ReactNode;
  /** Fact value */
  value: ReactNode;
}

/** What a confirmed action asks before it runs. */
export interface DocumentHeaderConfirm {
  /** Dialog title; name the document, e.g. "Cancel PO-2026-000781?". @default '<label> <number>?' */
  title?: ReactNode;
  /** What happens, e.g. "The vendor is told and the budget is released." @default locale.confirmContent */
  content?: ReactNode;
  /** Text of the button that runs the action. @default the action label */
  okText?: ReactNode;
  /** Text of the safe button (it has the focus when the dialog opens). @default locale.confirmCancel */
  cancelText?: ReactNode;
}

/** An action of a DocumentHeader. */
export interface DocumentHeaderAction extends HeaderAction<string> {
  /** Unique key */
  key: string;
  /** Button / menu text */
  label?: ReactNode;
  /** Icon */
  icon?: ReactNode;
  /** 'primary' gets a primary button; it is always given a button first and always sits last (rightmost) among the buttons */
  type?: ButtonType;
  /** Red button / menu item */
  danger?: boolean;
  /** Called when clicked (after the confirm dialog, if any); a returned Promise keeps the dialog's button loading, and a rejected one keeps the dialog open with the error's message */
  onClick?: () => void | PromiseLike<unknown>;
  /** Cannot be clicked */
  disabled?: boolean;
  /** With disabled: why it cannot be clicked, read by screen readers and shown in the menu */
  disabledReason?: string;
  /** Ask first in a dialog (true for the default texts); use it for danger actions. The safe button has the focus */
  confirm?: boolean | DocumentHeaderConfirm;
  /** Spinner on the button */
  loading?: boolean;
  /** Shown only in these statuses */
  statuses?: string[];
  /** false, or (status) => boolean, hides it (permissions) */
  can?: boolean | ((status: string) => boolean);
  /** Hidden */
  hidden?: boolean;
  /** Always in the "more" menu */
  overflow?: boolean;
}

export interface DocumentHeaderProps extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'style' | 'children' | 'title'>, PartProps<DocumentHeaderPart> {
  /** Document type, e.g. "Purchase Order" */
  type?: ReactNode;
  /** Document number */
  number?: ReactNode;
  /** A line under the number */
  title?: ReactNode;
  /** Current status key, used to pick the actions */
  status?: string;
  /** How the status shows: { label, color } (Tag color presets) or your own element */
  statusTag?: DocumentHeaderStatus | ReactNode;
  /** Key facts: creator, dates, vendor, amount... @default [] */
  meta?: DocumentHeaderMetaItem[];
  /** Actions. statuses: shown only in those statuses; can: false / (status) => boolean for permissions; overflow: always in the menu; primary ones get a button first and sit last among the buttons; danger items sit at the bottom of the menu under a line; confirm asks first. @default [] */
  actions?: DocumentHeaderAction[];
  /** Buttons shown before the rest go into the menu. @default 3 */
  maxActions?: number;
  /** Header width (px) below which actions fold into one button + menu. @default 640 */
  collapseBelow?: number;
  /** Shows a back button */
  onBack?: () => void;
  /** Name of the back button, saying where it leads, e.g. "Back to purchase orders". @default the locale text ('Back') */
  backLabel?: string;
  /** Heading level of the document number (the look stays the same). @default 1 */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Content above the title, e.g. a Breadcrumb */
  breadcrumb?: ReactNode;
  /** Content right of the title before the actions */
  extra?: ReactNode;
  /** Sticks to the top while scrolling (with a shadow once stuck). @default false */
  sticky?: boolean;
  /** Offset for sticky, e.g. under an app header. @default 0 */
  stickyTop?: number | string;
  /** Content under the meta, e.g. an Alert or Steps */
  children?: ReactNode;
  /** Label and Tag color per status key; the tag for the current status shows by itself when statusTag is left out */
  statusMap?: Record<string, DocumentHeaderStatus>;
  /** Texts: back, more, actions, confirmTitle, confirmContent, confirmCancel */
  locale?: ComponentLocaleProp<'DocumentHeader'>;
}

const isStatusDef = (v: DocumentHeaderStatus | ReactNode): v is DocumentHeaderStatus => !!v && typeof v === 'object' && 'label' in v;

const Ellipsis = createIcon('Ellipsis', [
  ['circle', { cx: '12', cy: '12', r: '1' }],
  ['circle', { cx: '19', cy: '12', r: '1' }],
  ['circle', { cx: '5', cy: '12', r: '1' }],
]);

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { ChevronDown, ChevronLeft, Ellipsis };

const DEFAULT_LOCALE: ComponentLocale<'DocumentHeader'> = {
  back: 'Back',
  more: 'More actions',
  actions: 'Actions',
  confirmTitle: (action, number) => `${action}${number ? ` ${number}` : ''}?`,
  confirmContent: 'This cannot be undone.',
  confirmCancel: 'Go back',
  confirmFailed: 'That did not go through, please try again.',
};

const isText = (v: unknown): v is string | number => typeof v === 'string' || typeof v === 'number';

/** True while a sticky header is stuck to the top (its sentinel has scrolled out of view). */
const useStuck = (sentinel: RefObject<HTMLElement | null>, enabled: boolean) => {
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const el = sentinel.current;
    if (!enabled || !el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([entry]) => setStuck(!entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [sentinel, enabled]);
  return stuck;
};

/**
 * The top of a document page (PR, PO, invoice, ...): its type, number and status, key facts, and
 * the actions allowed for the current status. Actions that don't fit go into a "more" menu; on a
 * narrow screen only the main action stays a button, on a row under the number (which wraps rather
 * than being cut short).
 *
 * @param {React.ReactNode} type        document type label, e.g. "Purchase Order"
 * @param {React.ReactNode} number      e.g. "PO-2026-000123"
 * @param {React.ReactNode} title       optional line under the number
 * @param {string} status               current status key (used to pick the actions)
 * @param {{label, color}|React.ReactNode} statusTag   how the status is shown (Tag color presets)
 * @param {{label, value}[]} meta       key facts: creator, dates, vendor, amount...
 * @param {{ key, label, icon?, type?, danger?, onClick?, disabled?, disabledReason?, loading?, statuses?, can?, hidden?, overflow?, confirm? }[]} actions
 *        statuses: shown only in these statuses; can: false / (status) => boolean for permissions;
 *        overflow: always in the "more" menu. Primary buttons always sit last (rightmost) among the buttons;
 *        danger items sit at the bottom of the menu under a line. confirm (true or { title, content, okText,
 *        cancelText }) asks in a dialog first, with the focus on the safe button; afterwards the focus goes
 *        back to the button or menu that started it. disabledReason says why a disabled action cannot run
 * @param {number} maxActions           buttons shown before the menu (default 3)
 * @param {number} collapseBelow        header width (px) under which actions fold (default 640)
 * @param {() => void} onBack           shows a back button
 * @param {React.ReactNode} breadcrumb  e.g. a <Breadcrumb>, above the title
 * @param {React.ReactNode} extra       content on the right of the title row, before the actions
 * @param {boolean} sticky              stays at the top while scrolling (with a shadow once stuck)
 * @param {number|string} stickyTop     offset for sticky, e.g. under an app header (default 0)
 * @param {{ [status]: { label, color? } }} statusMap   label + Tag color per status key; shows the tag for `status`
 *                                      when statusTag is left out
 * @param {React.ReactNode} children    content under the meta, e.g. Alerts or Steps
 * @param {object} classNames / styles  class / style per part: root, breadcrumb, back, type, number, status, title,
 *        actions, meta, meta-item, meta-label, meta-value, body (parts carry data-slot="document-header-<part>")
 * Defaults for every DocumentHeader can come from <ConfigProvider components={{ DocumentHeader: {...} }}>.
 */
export default function DocumentHeader(props: DocumentHeaderProps) {
  const {
  type,
  number,
  title,
  status,
  statusTag,
  meta = [],
  actions = [],
  maxActions = 3,
  collapseBelow = 640,
  onBack,
  backLabel,
  headingLevel = 1,
  breadcrumb,
  extra,
  sticky = false,
  stickyTop = 0,
  statusMap,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  children,
  ...rest
  } = useComponentProps('DocumentHeader', props);
  const slot = slots('document-header', { className, style, classNames, styles });
  const { ChevronDown, ChevronLeft, Ellipsis } = useIcons(ICONS);
  const locale = useComponentLocale('DocumentHeader', DEFAULT_LOCALE, localeProp);
  const Heading = `h${headingLevel}` as 'h1';
  const rootRef = useRef<HTMLElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  // under this width of the header the actions fold into one button + menu
  const narrow = useNarrow(rootRef, collapseBelow);
  const stuck = useStuck(sentinelRef, sticky);
  const { buttons, menu } = splitActions(actions, { status, max: maxActions, narrow });
  const confirmId = useId();
  // the action waiting in the confirm dialog, the element to focus afterwards, and the dialog's loading state
  const [pending, setPending] = useState<DocumentHeaderAction | null>(null);
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState<string | null>(null); // why the confirmed action did not go through
  const returnTo = useRef<HTMLElement | null>(null);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const runAction = (a: DocumentHeaderAction, from: HTMLElement | null) => {
    if (a.disabled || a.loading) return;
    if (!a.confirm) {
      a.onClick?.();
      return;
    }
    returnTo.current = from;
    setFailed(null);
    setPending(a);
  };
  // the dialog has opened: the safe button takes the focus (runs after the Modal has focused its panel)
  const wasPending = useRef(false);
  useEffect(() => {
    if (pending) {
      if (typeof document !== 'undefined') document.getElementById(confirmId)?.querySelector<HTMLElement>('[data-confirm-cancel]')?.focus({ preventScroll: true });
    } else if (wasPending.current) {
      // closed: back to the button that opened it, or to the "more" button when it came from the menu
      const target = returnTo.current?.isConnected ? returnTo.current : rootRef.current?.querySelector<HTMLElement>('[data-document-header-more]');
      target?.focus({ preventScroll: true });
      returnTo.current = null;
    }
    wasPending.current = !!pending;
  }, [pending, confirmId]);

  const closeConfirm = () => {
    if (!running) setPending(null);
  };
  // the dialog follows the action as it is now (a new text, handler or state); one that is gone keeps its last look
  const asked = pending && (actions.find((a) => a.key === pending.key) ?? pending);
  const okConfirm = async () => {
    if (!asked || running) return;
    setFailed(null);
    const result = asked.onClick?.();
    if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
      setRunning(true);
      try {
        await result;
        if (mountedRef.current) setPending(null);
      } catch (err) {
        // the dialog stays open and says why, so the user can try again or go back
        const cause = failureText(err, '').trim();
        if (mountedRef.current) setFailed(cause ? `${cause}${/[.!?]$/.test(cause) ? '' : '.'} ${locale.confirmFailed}` : locale.confirmFailed);
      } finally {
        if (mountedRef.current) setRunning(false);
      }
    } else {
      setPending(null);
    }
  };
  const confirmDef: DocumentHeaderConfirm = asked && typeof asked.confirm === 'object' ? asked.confirm : {};
  const pendingLabel = asked?.label;

  const tagDef = statusTag === undefined && status != null ? statusMap?.[status] : statusTag;
  const tag =
    isStatusDef(tagDef) ? (
      <Tag color={tagDef.color ?? 'default'} className={slot.cls('status')} style={slot.sty('status')}>
        {tagDef.label}
      </Tag>
    ) : (
      tagDef
    );

  // danger items come last (splitActions); a line keeps them apart from the rest
  const firstDanger = menu.findIndex((a) => a.danger);
  const menuItems = menu.flatMap((a, i) => {
    const item = { key: a.key, label: a.label, icon: a.loading ? <Loader2 className="animate-spin" /> : a.icon, danger: a.danger, disabled: a.disabled || a.loading, disabledReason: a.disabled ? a.disabledReason : undefined };
    return i === firstDanger && i > 0 ? [{ type: 'divider' as const, key: `${a.key}-divider` }, item] : [item];
  });
  const onMenu = ({ key }: DropdownMenuClickInfo) => {
    const a = menu.find((x) => x.key === key);
    if (a) runAction(a, null);
  };

  return (
    <>
      {sticky && <div ref={sentinelRef} aria-hidden="true" className="h-px" style={{ marginBottom: -1 }} />}
      <header
        ref={rootRef}
        {...rest}
        {...slot(
          'root',
          cx(
            'border-b border-line bg-surface px-4 py-3 text-ink sm:px-6 dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
            sticky && 'sticky z-20 transition-shadow',
            sticky && stuck && 'shadow-md'
          ),
          sticky ? { top: stickyTop } : undefined
        )}
      >
        {breadcrumb && <div {...slot('breadcrumb', 'mb-2 text-sm')}>{breadcrumb}</div>}
        {/* narrow: the actions move to a row of their own, so the number keeps the full width */}
        <div className={cx('flex items-start gap-3', narrow && 'flex-wrap gap-y-2')}>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={backLabel ?? locale.back}
              title={backLabel}
              {...slot('back', '-ml-1 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink/65 transition-colors hover:bg-black/5 hover:text-ink focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark')}
            >
              <ChevronLeft className="size-5" />
            </button>
          )}
          <div className="min-w-0 flex-1">
            {/* a text type is read as part of the heading instead ("Purchase order PO-001") */}
            {type && <div aria-hidden={typeof type === 'string' || undefined} {...slot('type', 'text-xs font-medium tracking-wide text-ink/65 uppercase dark:text-ink-dark/65')}>{type}</div>}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Heading {...slot('number', 'text-xl font-semibold [overflow-wrap:anywhere]')}>
                {typeof type === 'string' && type && <span className="sr-only">{type} </span>}
                {number}
              </Heading>
              {tag}
            </div>
            {title && <div {...slot('title', 'mt-0.5 text-sm text-ink/70 dark:text-ink-dark/70')}>{title}</div>}
          </div>
          {(extra || buttons.length > 0 || menu.length > 0) && (
            <div {...slot('actions', cx('flex shrink-0 items-center gap-2', narrow && 'w-full flex-wrap'))} role="group" aria-label={locale.actions}>
              {extra}
              {buttons.map((a) => (
                <Button
                  key={a.key}
                  type={a.type === 'primary' ? 'primary' : 'default'}
                  danger={a.danger}
                  icon={a.icon}
                  disabled={a.disabled}
                  disabledReason={a.disabledReason}
                  loading={a.loading}
                  onClick={(e) => runAction(a, e.currentTarget as HTMLElement)}
                >
                  {a.label}
                </Button>
              ))}
              {menu.length > 0 && (
                <Dropdown menu={{ items: menuItems, onClick: onMenu }} trigger={['click']} placement="bottomRight">
                  {narrow && buttons.length === 0 ? (
                    <Button data-document-header-more="">
                      {locale.actions}
                      <ChevronDown className="size-4" />
                    </Button>
                  ) : (
                    <Button icon={<Ellipsis />} aria-label={locale.more} data-document-header-more="" />
                  )}
                </Dropdown>
              )}
            </div>
          )}
        </div>
        {meta.length > 0 && (
          <dl {...slot('meta', 'mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:flex sm:flex-wrap')}>
            {meta.map((m, i) => (
              <div key={m.key ?? i} {...slot('meta-item', 'min-w-0')}>
                <dt {...slot('meta-label', 'text-xs text-ink/65 dark:text-ink-dark/65')}>{m.label}</dt>
                <dd {...slot('meta-value', 'font-medium [overflow-wrap:anywhere]')}>{m.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {children && <div {...slot('body', 'mt-3')}>{children}</div>}
      </header>
      <Modal
        id={confirmId}
        open={!!pending}
        width={440}
        title={confirmDef.title ?? (isText(pendingLabel) ? locale.confirmTitle(String(pendingLabel), isText(number) ? String(number) : '') : pendingLabel)}
        onCancel={closeConfirm}
        maskClosable={false}
        footer={
          <>
            <Button data-confirm-cancel="" disabled={running} onClick={closeConfirm}>
              {confirmDef.cancelText ?? locale.confirmCancel}
            </Button>
            <Button type="primary" danger={asked?.danger} loading={running || asked?.loading} disabled={!running && asked?.disabled} onClick={okConfirm}>
              {confirmDef.okText ?? pendingLabel}
            </Button>
          </>
        }
        destroyOnHidden
      >
        {confirmDef.content ?? locale.confirmContent}
        {failed && (
          <p role="alert" className="mt-3 text-sm text-danger dark:text-danger-light">
            {failed}
          </p>
        )}
      </Modal>
    </>
  );
}
