import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { clearDraft, defaultDraftStorage, readDraft, sameDraftValues, writeDraft } from '@klaveriuzent/essential-ui-core/Form/draft.js';
import type { DraftStorage, FormDraft } from '@klaveriuzent/essential-ui-core/Form/draft.js';
import { relativeTime } from '@klaveriuzent/essential-ui-core/time.js';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import { alertBoxLook, alertDescriptionLook, alertIconLook, alertSetup } from '@klaveriuzent/essential-ui-core/recipes/alert.js';
import { buttonLook } from '@klaveriuzent/essential-ui-core/recipes/button.js';
import { Info } from '../../lib/icons.tsx';
import { useNow } from '../../lib/useNow.ts';
import type { CSSProperties, ReactNode } from 'react';

export type { DraftStorage };

const NOTICE_SETUP = alertSetup({ type: 'info', showIcon: true });
const NOTICE = {
  setup: NOTICE_SETUP,
  box: alertBoxLook(NOTICE_SETUP),
  primary: buttonLook({ type: 'primary', size: 'small' }),
  secondary: buttonLook({ size: 'small' }),
};

/** Form `draft` settings: keep unsent values in the browser and offer them back. */
export interface FormDraftConfig {
  /** Name of the draft, unique per form (and per record when editing: "po-edit-1023"). */
  key: string;
  /** Wait this long (ms) after the last change before saving. @default 800 */
  debounce?: number;
  /** Where drafts are kept. @default localStorage */
  storage?: DraftStorage;
  /** Drafts older than this many days are dropped (0 = keep). @default 7 */
  maxAgeDays?: number;
  /** ask: a notice offers to continue the draft or discard it; auto: the draft is filled in right away. @default 'ask' */
  restore?: 'ask' | 'auto';
  /** Fields that are never saved (passwords, attachments). Files and functions are never saved anyway. */
  exclude?: string[];
  /** The draft was filled into the form. */
  onRestore?: (values: Record<string, unknown>) => void;
  /** The draft was thrown away from the notice. */
  onDiscard?: () => void;
  /** The draft was saved. */
  onSave?: (savedAt: number) => void;
}

const DEFAULT_LOCALE = {
  lang: 'en',
  found: 'You have an unsent draft of this form.',
  savedAgo: (when: string) => `Saved ${when}.`,
  restore: 'Continue draft',
  discard: 'Discard',
  saving: 'Saving draft...',
  saved: (time: string) => `Draft saved ${time}`,
  restored: 'Draft restored',
  savedShort: 'Draft saved',
  failed: 'The draft cannot be saved in this browser',
  discarded: 'Draft discarded.',
  undo: 'Undo',
  unsaved: 'Unsaved changes',
};

type DraftLocale = typeof DEFAULT_LOCALE;

/** The draft state a form shares with Form.DraftStatus. */
interface DraftState {
  /** failed: the storage refused the draft (full, blocked, private mode) */
  status: 'idle' | 'pending' | 'saved' | 'restored' | 'failed';
  savedAt: number | null;
  locale: DraftLocale;
  /** the form has unsaved changes (Form dirtyGuard) */
  unsaved?: boolean;
}
const DraftContext = createContext<DraftState | null>(null);

/** What useFormDraft gives the Form. */
export interface FormDraftApi {
  /** Call on every change made by the user. */
  changed(values: Record<string, unknown>): void;
  /** Call after a successful submit or a reset. */
  clear(): void;
  /** The notice to render at the top of the form (or null). */
  notice: ReactNode;
  /** Wraps the form's children so Form.DraftStatus can read the state (and whether the form has unsaved changes). */
  provide(children: ReactNode, extra?: { unsaved?: boolean }): ReactNode;
}

/**
 * Draft handling for a Form: saves the values a short while after each change, finds a saved draft on
 * mount and offers it back (or fills it in), and clears it once the form is sent.
 */
export function useFormDraft(
  draft: string | FormDraftConfig | undefined,
  {
    getValues,
    setValues,
    initialValues,
    getExclude,
  }: {
    getValues: () => Record<string, unknown>;
    setValues: (v: Record<string, unknown>) => void;
    initialValues: Record<string, unknown>;
    /** more fields never saved (the form's password fields) */
    getExclude?: () => string[];
  },
): FormDraftApi {
  const config: FormDraftConfig | null = typeof draft === 'string' ? { key: draft } : (draft ?? null);
  const locale = useComponentLocale('FormDraft', DEFAULT_LOCALE);
  const storage = config ? (config.storage ?? defaultDraftStorage()) : null;
  const key = config?.key ?? '';
  const latest = useRef({ config, setValues, getValues, getExclude });
  latest.current = { config, setValues, getValues, getExclude };

  // a saved draft found on mount (and not equal to the starting values)
  const [found, setFound] = useState<FormDraft | null>(null);
  // the draft just thrown away from the notice, while "Undo" is offered
  const [discarded, setDiscarded] = useState<FormDraft | null>(null);
  const undoRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef<HTMLButtonElement>(null);
  // after Discard / Undo the button pressed goes away: focus moves to the one that takes its place
  const focusNext = useRef<'undo' | 'restore' | null>(null);
  useEffect(() => {
    const target = focusNext.current === 'undo' ? undoRef.current : focusNext.current === 'restore' ? restoreRef.current : null;
    focusNext.current = null;
    target?.focus();
  });
  // "saved 3 minutes ago" keeps up while the notice is open
  const now = useNow(30000, !!found);
  const [state, setState] = useState<Omit<DraftState, 'locale'>>({
    status: 'idle',
    savedAt: null,
  });
  // the change waiting to be saved, with the draft name and storage it was made under
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pending = useRef<{ config: FormDraftConfig; storage: DraftStorage | null } | null>(null);
  const save = () => {
    const p = pending.current;
    pending.current = null;
    clearTimeout(timer.current);
    if (!p) return;
    const c = p.config;
    const values = latest.current.getValues();
    if (sameDraftValues(values, initialValues)) {
      clearDraft(p.storage, c.key);
      setState({ status: 'idle', savedAt: null });
      return;
    }
    // password fields are never kept, on top of the fields named in `exclude`
    const exclude = [...(c.exclude ?? []), ...(latest.current.getExclude?.() ?? [])];
    const at = writeDraft(p.storage, c.key, values, { exclude });
    if (at !== null) {
      setState({ status: 'saved', savedAt: at });
      c.onSave?.(at);
    } else setState((s) => ({ ...s, status: 'failed' })); // full or blocked storage: say so instead of failing silently
  };
  const saveRef = useRef(save);
  saveRef.current = save;

  // the key this form last looked for a draft under: StrictMode runs the effect twice, onRestore fires once
  const checked = useRef<string | null>(null);
  useEffect(() => {
    if (!key) return undefined;
    // a change still waiting is saved under the key it was typed for, on unmount or when the key changes
    const done = () => saveRef.current();
    if (checked.current === key) return done;
    checked.current = key;
    const d = readDraft(storage, key, {
      maxAgeDays: latest.current.config?.maxAgeDays,
    });
    if (!d || sameDraftValues(d.values, initialValues)) {
      if (d) clearDraft(storage, key);
      setFound(null);
      return done;
    }
    if (latest.current.config?.restore === 'auto') {
      latest.current.setValues(d.values);
      latest.current.config?.onRestore?.(d.values);
      setState({ status: 'restored', savedAt: d.savedAt });
      setFound(null);
    } else setFound(d);
    return done;
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  // leaving the page (closing the tab, switching apps on a phone) saves right away
  useEffect(() => {
    if (!key || typeof window === 'undefined') return undefined;
    const flush = () => saveRef.current();
    const onVisibility = () => document.visibilityState === 'hidden' && flush();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [key]);

  const api: FormDraftApi = {
    changed: () => {
      if (!config) return;
      // typing while the notice is still open means starting fresh: the old draft makes way
      if (found) setFound(null);
      if (discarded) setDiscarded(null);
      setState((s) => ({ ...s, status: 'pending' }));
      clearTimeout(timer.current);
      pending.current = { config, storage };
      timer.current = setTimeout(() => saveRef.current(), Math.max(0, config.debounce ?? 800));
    },
    clear: () => {
      if (!config) return;
      clearTimeout(timer.current);
      pending.current = null;
      clearDraft(storage, config.key);
      setFound(null);
      setDiscarded(null);
      setState({ status: 'idle', savedAt: null });
    },
    // drawn with the Alert and Button looks, without those components: a Form stays small without drafts
    // role status: the offer is read politely, it does not interrupt
    notice: discarded ? (
      <div role="status" data-slot="form-draft-notice" className={cx(NOTICE.box.className, 'mb-5')} style={NOTICE.box.style}>
        <span className={alertIconLook(NOTICE.setup)}>
          <Info aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">{locale.discarded}</div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            ref={undoRef}
            type="button"
            {...NOTICE.secondary}
            onClick={() => {
              // put the draft back where it was, with its own time
              writeDraft(storage, key, discarded.values, { now: discarded.savedAt });
              focusNext.current = 'restore';
              setFound(discarded);
              setDiscarded(null);
            }}
          >
            {locale.undo}
          </button>
        </div>
      </div>
    ) : found ? (
      <div role="status" data-slot="form-draft-notice" className={cx(NOTICE.box.className, 'mb-5')} style={NOTICE.box.style}>
        <span className={alertIconLook(NOTICE.setup)}>
          <Info aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div>{locale.found}</div>
          <div className={alertDescriptionLook(NOTICE.setup)}>{locale.savedAgo(relativeTime(found.savedAt, Math.max(now, found.savedAt), locale.lang))}</div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            ref={restoreRef}
            type="button"
            {...NOTICE.primary}
            onClick={() => {
              latest.current.setValues(found.values);
              config?.onRestore?.(found.values);
              setFound(null);
              setState({ status: 'restored', savedAt: found.savedAt });
            }}
          >
            {locale.restore}
          </button>
          <button
            type="button"
            {...NOTICE.secondary}
            onClick={() => {
              clearDraft(storage, key);
              config?.onDiscard?.();
              focusNext.current = 'undo';
              setDiscarded(found);
              setFound(null);
            }}
          >
            {locale.discard}
          </button>
        </div>
      </div>
    ) : null,
    provide: (children, extra) => <DraftContext.Provider value={{ ...state, locale, unsaved: !!extra?.unsaved }}>{children}</DraftContext.Provider>,
  };
  return api;
}

/** Props of Form.DraftStatus. */
export interface FormDraftStatusProps {
  className?: string;
  style?: CSSProperties;
}

/**
 * A short line about the form's draft: "Saving draft..." while typing, then "Draft saved 10:32", or "The draft
 * cannot be saved in this browser". Put it inside a Form that has `draft`, e.g. next to the submit buttons.
 * Without a draft it shows "Unsaved changes" when the Form has `dirtyGuard`; otherwise it renders nothing.
 * Screen readers hear only "Draft saved" (once) and the failure, not every "Saving draft...".
 */
export function FormDraftStatus(props: FormDraftStatusProps) {
  const { className, style } = useComponentProps('Form.DraftStatus', props);
  const state = useContext(DraftContext);
  const time = state?.savedAt
    ? new Date(state.savedAt).toLocaleTimeString(state.locale.lang, {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '';
  if (!state || (state.status === 'idle' && !state.unsaved)) return null;
  const t = state.locale;
  const text =
    state.status === 'idle'
      ? t.unsaved
      : state.status === 'pending'
        ? t.saving
        : state.status === 'failed'
          ? t.failed
          : state.status === 'restored' && !time
            ? t.restored
            : t.saved(time);
  // only the outcome is announced: "Draft saved", or the failure
  const spoken = state.status === 'saved' ? t.savedShort : state.status === 'failed' ? t.failed : '';
  return (
    <span data-slot="form-draft-status" className={cx('text-xs', state.status === 'failed' ? 'text-danger dark:text-danger-light' : 'text-ink/60 dark:text-ink-dark/60', className)} style={style}>
      <span aria-hidden={spoken ? true : undefined}>{text}</span>
      <span role="status" className="sr-only">
        {spoken}
      </span>
    </span>
  );
}
