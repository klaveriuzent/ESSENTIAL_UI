import { useEffect, useId, useRef, useState } from 'react';
import { failureText } from '@klaveriuzent/essential-ui-core/Modal/dialog.js';
import { joinReason, reasonProblem } from '@klaveriuzent/essential-ui-core/ReasonModal/reason.js';
import Input from '../Input/Input.tsx';
import Modal from '../Modal/Modal.tsx';
import Button from '../Button/Button.tsx';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { ModalCancelEvent, ModalPart, ModalProps } from '../Modal/Modal.tsx';
import type { ReactNode } from 'react';

/** Parts of a ReasonModal: the Modal's parts (data-slot="modal-<part>") plus its own (data-slot="reason-modal-<part>"). */
export type ReasonModalPart = ModalPart | 'description' | 'reasons' | 'reasons-label' | 'reason' | 'label' | 'note' | 'hint' | 'error';

/** The second argument of ReasonModal onOk. */
export interface ReasonModalDetail {
  /** The quick reasons picked */
  reasons: string[];
  /** The note, trimmed */
  note: string;
}

export interface ReasonModalProps
  extends Omit<ModalProps, 'onOk' | 'onCancel' | 'okText' | 'locale' | 'className' | 'style' | 'classNames' | 'styles' | 'children'>,
    PartProps<ReasonModalPart> {
  /** Whether it is shown. @default false */
  open?: boolean;
  /** Title */
  title?: ReactNode;
  /** Text above the reasons, e.g. which document this is about */
  description?: ReactNode;
  /** Quick reasons; several can be picked. @default [] */
  reasons?: string[];
  /** A reason or a note is needed. @default true */
  required?: boolean;
  /**
   * Receives the reasons and note joined; returning a Promise keeps the OK button loading until it settles. When the
   * Promise rejects (or onOk throws) the dialog stays open with the input kept and shows the error's message.
   */
  onOk?: (reason: string, detail: ReasonModalDetail) => void | PromiseLike<unknown>;
  /** On cancel */
  onCancel?: (e: ModalCancelEvent) => void;
  /** OK button text; name the action, e.g. 'Reject request'. @default the locale's OK text */
  okText?: ReactNode;
  /** Red OK button (reject). @default false */
  danger?: boolean;
  /** Note length limit. @default 500 */
  maxLength?: number;
  /** Minimum length of a typed note, shown as a hint and checked on OK. A picked quick reason alone is still enough. */
  minLength?: number;
  /** Override built-in texts */
  locale?: ComponentLocaleProp<'ReasonModal'>;
}

const DEFAULT_LOCALE = {
  quickReasons: 'Common reasons',
  note: 'Note',
  reason: 'Reason',
  placeholder: 'Explain the reason',
  required: 'Please give a reason',
  requiredPick: 'Pick at least one reason or write a note',
  requiredHint: 'Required: write a reason',
  requiredPickHint: 'Required: pick a reason or write a note',
  minLength: (n: number) => `At least ${n} characters`,
  tooShort: (n: number) => `Write at least ${n} characters`,
  failed: 'Could not save. Your input is still here, please try again.',
  cancel: 'Cancel',
  busy: 'Still saving. Please wait.',
};

// parts that belong to the Modal underneath and are passed on to it
const MODAL_PARTS: ModalPart[] = ['root', 'mask', 'wrapper', 'header', 'title', 'close', 'body', 'footer'];
const pick = <V,>(map: Partial<Record<string, V>> | undefined, keys: readonly string[]): Partial<Record<string, V>> | undefined => {
  if (!map) return undefined;
  const out: Partial<Record<string, V>> = {};
  for (const k of keys) if (map[k] != null) out[k] = map[k];
  return out;
};

/**
 * Confirmation dialog that asks why, e.g. when rejecting or sending a request back for revision.
 * Quick reasons are chips the user can pick (several allowed), plus a free note. (Built on
 * Modal.)
 *
 * @param {boolean} open
 * @param {ReactNode} title
 * @param {ReactNode} description       text above the reasons, e.g. which document this is about
 * @param {string[]} reasons            quick reasons shown as chips
 * @param {boolean} required            a chip or a note is needed before OK (default true); said as text above the fields
 * @param {(reason: string, detail: {reasons: string[], note: string}) => void|Promise} onOk
 *        reason joins the chips and the note ("Price too high. Ask for a second quotation"); a returned
 *        Promise keeps the OK button spinning until it settles; a rejected one keeps the dialog open, the input
 *        kept, with its message (role="alert") so OK can be pressed again
 * @param {() => void} onCancel
 * @param {ReactNode} okText            name the action ('Reject request'); default the locale's OK text
 * @param {boolean} danger              red OK button (reject); default false (revision)
 * @param {number} maxLength            note length limit, shown as a counter
 * @param {number} minLength            minimum length of a typed note, shown as a hint and checked on OK
 * Once something is picked or typed, a click outside does nothing and Cancel / × / Esc ask before the input is lost.
 * @param {object} locale               override texts
 * @param {object} classNames / styles  class / style per part. Dialog parts, passed on to the Modal: root (the panel),
 *        mask, wrapper, header, title, close, body, footer (data-slot="modal-<part>"). Own parts: description,
 *        reasons, reasons-label, reason, label, hint, note, error (data-slot="reason-modal-<part>")
 * className / style / id / aria-* reach the dialog panel.
 * Defaults for every ReasonModal can come from <ConfigProvider components={{ ReasonModal: {...} }}>.
 */
export default function ReasonModal(props: ReasonModalProps) {
  const {
  open = false,
  title,
  description,
  reasons = [],
  required = true,
  onOk,
  onCancel,
  okText,
  danger = false,
  maxLength = 500,
  minLength,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  ...rest
  } = useComponentProps('ReasonModal', props);
  const slot = slots('reason-modal', { classNames, styles });
  const locale = useComponentLocale('ReasonModal', DEFAULT_LOCALE, localeProp);
  const [picked, setPicked] = useState<string[]>([]);
  const [note, setNote] = useState('');
  // why OK did not go through: a check that failed, or the message of a failed onOk
  const [error, setError] = useState<'required' | 'short' | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [waiting, setWaiting] = useState(false); // closing was tried while saving
  const noteId = useId();
  const requiredId = useId();
  const minId = useId();
  const errorId = useId();
  const descriptionId = useId();
  const reasonsId = useId();
  // set at once (state lags a render), so OK pressed again while onOk is pending runs nothing
  const busy = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // every opening starts empty
  useEffect(() => {
    if (open) {
      setPicked([]);
      setNote('');
      setError(null);
      setFailed(null);
      setLoading(false);
      setWaiting(false);
      busy.current = false;
    }
  }, [open]);

  const min = Math.max(0, Math.floor(minLength || 0));
  const reasonText = joinReason(picked, note);
  const hasInput = picked.length > 0 || note.trim() !== '';
  const toggle = (r: string) => {
    setPicked((p) => (p.includes(r) ? p.filter((x) => x !== r) : [...p, r]));
    setError(null);
  };

  const ok = async () => {
    if (busy.current) return;
    const problem = reasonProblem({ required, picked, note, minLength: min });
    if (problem) {
      setError(problem);
      setFailed(null);
      // the note is where the person fixes it
      if (typeof document !== 'undefined') document.getElementById(noteId)?.focus();
      return;
    }
    setFailed(null);
    // a failure is shown in the dialog and not thrown again: nobody awaits this click handler
    const fail = (err: unknown) => {
      busy.current = false;
      if (!alive.current) return;
      setLoading(false);
      // the cause (the error's message, when it has one) and what to do next
      const cause = failureText(err, '').trim();
      setFailed(cause && cause !== locale.failed ? `${cause}${/[.!?]$/.test(cause) ? '' : '.'} ${locale.failed}` : locale.failed);
    };
    let result: PromiseLike<unknown> | undefined;
    busy.current = true;
    try {
      result = onOk?.(reasonText, { reasons: picked, note: note.trim() }) as PromiseLike<unknown> | undefined;
    } catch (err) {
      fail(err);
      return;
    }
    if (result && typeof result.then === 'function') {
      setWaiting(false);
      setLoading(true);
      try {
        await result;
      } catch (err) {
        fail(err);
        return;
      }
      busy.current = false;
      if (alive.current) setLoading(false);
    } else {
      busy.current = false;
    }
  };

  const requiredHint = required ? (reasons.length > 0 ? locale.requiredPickHint : locale.requiredHint) : null;
  const minHint = min ? locale.minLength(min) : null;
  const errorText =
    failed ?? (error === 'required' ? (reasons.length > 0 ? locale.requiredPick : locale.required) : error === 'short' ? locale.tooShort(min) : null);
  const describedBy = [requiredHint && requiredId, minHint && minId, errorText && errorId].filter(Boolean).join(' ') || undefined;

  return (
    <Modal
      open={open}
      title={title}
      onOk={ok}
      // the save cannot be taken back halfway: closing waits for it and says so
      onCancel={(e) => (loading ? setWaiting(true) : onCancel?.(e))}
      okText={okText}
      // typed or picked input is not lost by a slip: a click outside does nothing, Cancel / × / Esc ask first
      dirty={hasInput && !loading}
      cancelText={locale.cancel}
      confirmLoading={loading}
      okButtonProps={{ danger }}
      destroyOnHidden
      aria-describedby={description ? descriptionId : undefined}
      {...rest}
      className={className}
      style={style}
      classNames={pick(classNames, MODAL_PARTS)}
      styles={pick(styles, MODAL_PARTS)}
    >
      {description && <div id={descriptionId} {...slot('description', 'mb-4 text-sm text-ink/70 dark:text-ink-dark/70')}>{description}</div>}
      {requiredHint && (
        <p id={requiredId} {...slot('hint', 'mb-2 text-sm text-ink/70 dark:text-ink-dark/70')}>
          {requiredHint}
        </p>
      )}
      {reasons.length > 0 && (
        <div role="group" aria-labelledby={reasonsId} {...slot('reasons', 'mb-4')}>
          <div id={reasonsId} {...slot('reasons-label', 'mb-2 text-sm text-ink/70 dark:text-ink-dark/70')}>{locale.quickReasons}</div>
          <div className="flex flex-wrap gap-2">
            {reasons.map((r) => (
              <Button
                key={r}
                size="small"
                shape="round"
                disabled={loading}
                variant={picked.includes(r) ? 'filled' : 'outlined'}
                color={picked.includes(r) ? (danger ? 'danger' : 'primary') : 'default'}
                aria-pressed={picked.includes(r)}
                className={slot.cls('reason')}
                style={slot.sty('reason')}
                onClick={() => toggle(r)}
              >
                {r}
              </Button>
            ))}
          </div>
        </div>
      )}
      <label htmlFor={noteId} {...slot('label', 'mb-2 block text-sm text-ink/70 dark:text-ink-dark/70')}>
        {/* next to quick reasons it is an extra note; alone it is the reason itself */}
        {reasons.length ? locale.note : locale.reason}
      </label>
      {minHint && (
        <p id={minId} {...slot('hint', '-mt-1 mb-2 text-xs text-ink/65 dark:text-ink-dark/65')}>
          {minHint}
        </p>
      )}
      <Input.TextArea
        id={noteId}
        rows={3}
        readOnly={loading}
        value={note}
        onChange={(e) => {
          setNote(e.target.value);
          setError(null);
        }}
        placeholder={locale.placeholder}
        maxLength={maxLength}
        showCount
        status={error ? 'error' : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={slot.cls('note')}
        style={slot.sty('note')}
      />
      {errorText && (
        <div id={errorId} role="alert" {...slot('error', 'mt-1 text-sm text-danger dark:text-danger-light')}>
          {errorText}
        </div>
      )}
      <div role="status" className="mt-2 text-sm text-ink/70 empty:mt-0 dark:text-ink-dark/70">
        {loading && waiting ? locale.busy : null}
      </div>
    </Modal>
  );
}
