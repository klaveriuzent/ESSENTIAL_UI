import { useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from '../ConfigProvider/portal.tsx';
import { cx, tw } from '@klaveriuzent/essential-ui-core/cx.js';
import { computePosition } from '@klaveriuzent/essential-ui-core/floating.js';
import { useEscapeLayer } from '../../lib/overlay.ts';
import { FormItemContext, innerInput } from '../Form/context.ts';
import { describedBy } from '@klaveriuzent/essential-ui-core/Input/count.js';
import type { CSSProperties, ChangeEvent, InputHTMLAttributes, KeyboardEvent, ReactNode, RefObject } from 'react';
import type { Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale } from '../ConfigProvider/context.ts';
import type { ClassValue } from '@klaveriuzent/essential-ui-core/cx.js';
import type { DisabledTimeRules } from '@klaveriuzent/essential-ui-core/TimePicker/time.js';
import { firstAllowed, fitTime, formatTime, from12, makeAllowed, nextEnabled, parseTime, parseValue, parts, snapTime, timeGrid, to12, toSeconds, toValue } from '@klaveriuzent/essential-ui-core/TimePicker/time.js';

const nowSeconds = () => {
  const d = new Date();
  return toSeconds(d.getHours(), d.getMinutes(), d.getSeconds());
};

/**
 * One time text field + its popup of columns (hour, minute, second?, AM/PM?). Used by TimePicker
 * (one) and TimeRangePicker (two). The field box around it belongs to the caller.
 * Focus stays in the input; the columns are listboxes driven by aria-activedescendant.
 * `slot` is the caller's part helper (slots('time-picker', ...)): input, popup, columns, column, column-title,
 * cell, extra, footer, now, ok. `renderExtraFooter` adds content above the Now / OK row.
 */
/** Parts of the popup and input that TimeInput draws through the caller's slot helper. */
type TimeInputPart = 'input' | 'popup' | 'columns' | 'column' | 'column-title' | 'cell' | 'extra' | 'footer' | 'now' | 'ok';

/** Props of the inner time field (internal: TimePicker and TimeRangePicker pass them). */
interface TimeInputProps {
  value: string | null;
  onCommit: (value: string | null) => void;
  showSeconds: boolean;
  use12Hours: boolean;
  hourStep: number;
  minuteStep: number;
  secondStep: number;
  min?: string;
  max?: string;
  disabledTime?: () => DisabledTimeRules | null | undefined;
  /** extra rule on top of min / max / disabledTime (the end of a range: after the start) */
  filter?: (sec: number) => boolean;
  texts: ComponentLocale<'TimePicker'>;
  disabled: boolean;
  readOnly: boolean;
  placeholder?: string;
  id?: string;
  /** element the popup is placed under (the field box); the input itself without it */
  anchorRef?: RefObject<HTMLElement | null>;
  inputRef?: RefObject<HTMLInputElement | null>;
  className?: string;
  slot: Slot<TimeInputPart>;
  renderExtraFooter?: () => ReactNode;
  /** extra props for the native <input> */
  inputProps?: InputHTMLAttributes<HTMLInputElement>;
  /** told when a typed time cannot be used (the message) and when that is over (null); the caller shows it */
  onError?: (message: string | null) => void;
  /** id of the element the caller shows the message in (linked with aria-describedby while there is one) */
  errorId?: string;
}

/** One popup column: its items are the hours / minutes / seconds / periods. */
interface TimeColumn {
  key: 'h' | 'm' | 's' | 'p';
  label: string;
  items: { key: number | string; text: string; off: boolean; on: boolean; to: () => number | null }[];
}

export default function TimeInput({
  value,
  onCommit,
  showSeconds,
  use12Hours,
  hourStep,
  minuteStep,
  secondStep,
  min,
  max,
  disabledTime,
  filter,
  texts,
  disabled,
  readOnly,
  placeholder,
  id,
  anchorRef,
  inputRef: inputRefProp,
  className,
  slot,
  renderExtraFooter,
  inputProps = {},
  onError,
  errorId,
}: TimeInputProps) {
  const { onKeyDown: onKeyDownProp, onBlur: onBlurProp, 'aria-describedby': ownDescribedBy, 'aria-invalid': ownInvalid, ...rest } = inputProps;
  const item = useContext(FormItemContext);
  const fmt = useMemo(() => ({ showSeconds, use12Hours, am: texts.am, pm: texts.pm, separator: texts.separator }), [showSeconds, use12Hours, texts.am, texts.pm, texts.separator]);
  const steps = { hourStep, minuteStep, secondStep, showSeconds };
  const valueSec = parseValue(value ?? '');
  const shown = formatTime(valueSec, fmt);

  const [open, setOpen] = useState(false);
  useEscapeLayer(open);
  const [text, setText] = useState(shown);
  const [error, setError] = useState<string | null>(null); // a typed time that cannot be used
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  const [draft, setDraft] = useState<number | null>(null); // seconds picked in the popup (not committed yet)
  const [col, setCol] = useState(0); // column the arrow keys move in
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const ownInputRef = useRef<HTMLInputElement>(null);
  const inputRef = inputRefProp ?? ownInputRef;
  const panelRef = useRef<HTMLDivElement>(null);
  const listRefs = useRef<(HTMLUListElement | null)[]>([]);
  const smooth = useRef(false);
  const uid = useId();
  const panelId = `${uid}-panel`;

  useEffect(() => {
    setText(shown);
    setError(null);
  }, [shown]);
  useEffect(() => onErrorRef.current?.(error), [error]);
  // the caller's message goes away with the field
  useEffect(() => () => onErrorRef.current?.(null), []);

  // the rules and columns; filter / disabledTime are read fresh on every render
  const allowed = makeAllowed({ min, max, disabledTime, filter });
  const grid = timeGrid({ hourStep, minuteStep, secondStep, showSeconds, allowed });
  const okTime = (sec: number | null): sec is number => {
    if (sec === null) return false;
    const p = parts(sec);
    return grid.hours.includes(p.h) && grid.minutes.includes(p.m) && grid.seconds.includes(p.s) && !grid.secondOff(p.h, p.m, p.s);
  };
  /** Typed text -> an allowed time (snapped to the steps), or null. */
  const fromText = (t: string): number | null => {
    const sec = snapTime(parseTime(t, fmt), steps);
    return okTime(sec) ? sec : null;
  };
  /** What is wrong with a typed text that fromText() refused: not a time, before min / after max, or blocked. */
  const problem = (t: string): string => {
    const sec = parseTime(t, fmt);
    if (sec === null) return texts.invalid(t.trim());
    const minSec = parseValue(min ?? '');
    const maxSec = parseValue(max ?? '');
    if (minSec !== null && sec < minSec) return texts.minTime(formatTime(minSec, fmt));
    if (maxSec !== null && sec > maxSec) return texts.maxTime(formatTime(maxSec, fmt));
    return texts.unavailable(formatTime(sec, fmt));
  };
  const base = () => {
    if (okTime(valueSec)) return valueSec;
    const now = snapTime(nowSeconds(), steps);
    if (okTime(now)) return now;
    const p = parts(now ?? 0); // parts(null) would read as midnight too
    return fitTime(p.h, p.m, p.s, grid) ?? firstAllowed(grid);
  };
  const cursor = draft ?? (open ? base() : null);
  // the cursor counts as chosen once something was picked, or when it is the current value
  const picked = draft !== null || (cursor !== null && cursor === valueSec);
  const cur = parts(cursor ?? 0);

  // columns: [{ key, label, items: [{ value (seconds when chosen), text, off, selected, current }] }]
  const columns: TimeColumn[] = [];
  const pick = (h: number, m: number, s: number): number | null => (grid.hourOff(h) ? null : fitTime(h, m, s, grid));
  if (use12Hours) {
    const pm = cur.h >= 12;
    const hours = grid.hours.filter((h) => h >= 12 === pm).sort((a, b) => (a % 12) - (b % 12));
    columns.push({
      key: 'h',
      label: texts.hour,
      items: hours.map((h) => ({ key: h, text: String(to12(h).hour).padStart(2, '0'), off: grid.hourOff(h), on: h === cur.h, to: () => pick(h, cur.m, cur.s) })),
    });
  } else {
    columns.push({
      key: 'h',
      label: texts.hour,
      items: grid.hours.map((h) => ({ key: h, text: String(h).padStart(2, '0'), off: grid.hourOff(h), on: h === cur.h, to: () => pick(h, cur.m, cur.s) })),
    });
  }
  columns.push({
    key: 'm',
    label: texts.minute,
    items: grid.minutes.map((m) => ({ key: m, text: String(m).padStart(2, '0'), off: grid.minuteOff(cur.h, m), on: m === cur.m, to: () => fitTime(cur.h, m, cur.s, grid) })),
  });
  if (showSeconds) {
    columns.push({
      key: 's',
      label: texts.second,
      items: grid.seconds.map((s) => ({ key: s, text: String(s).padStart(2, '0'), off: grid.secondOff(cur.h, cur.m, s), on: s === cur.s, to: () => toSeconds(cur.h, cur.m, s) })),
    });
  }
  if (use12Hours) {
    const half = (isPm: boolean): number[] => grid.hours.filter((h) => h >= 12 === isPm);
    const toHalf = (isPm: boolean): number | null => {
      // same clock hour in the other half, else its first allowed hour
      const want = from12(to12(cur.h).hour, isPm);
      for (const h of [want, ...half(isPm)]) {
        const sec = grid.hours.includes(h) ? pick(h, cur.m, cur.s) : null;
        if (sec !== null) return sec;
      }
      return null;
    };
    columns.push({
      key: 'p',
      label: texts.period,
      items: [false, true].map((isPm) => ({
        key: isPm ? 'pm' : 'am',
        text: isPm ? texts.pm : texts.am,
        off: half(isPm).every((h) => grid.hourOff(h)),
        on: cur.h >= 12 === isPm,
        to: () => toHalf(isPm),
      })),
    });
  }
  const activeCol = Math.min(col, columns.length - 1);
  const activeIndex = columns[activeCol]?.items.findIndex((it) => it.on) ?? -1;
  const optionId = (c: number, i: number): string => `${uid}-c${c}-${i}`;

  const place = useCallback(() => {
    const anchor = anchorRef?.current ?? inputRef.current;
    if (!anchor || !panelRef.current) return;
    const p = computePosition(anchor.getBoundingClientRect(), panelRef.current.offsetWidth, panelRef.current.offsetHeight, 'bottomLeft', 4);
    setPos({ top: p.top, left: p.left });
  }, [anchorRef, inputRef]);

  const openPanel = () => {
    if (disabled || readOnly || open) return;
    setDraft(null);
    setCol(0);
    setPos(null);
    smooth.current = false;
    setOpen(true);
  };

  const commitSec = (sec: number) => {
    const next = toValue(sec, showSeconds);
    if (next !== (value ?? null)) onCommit(next);
    setText(formatTime(sec, fmt));
    setError(null);
  };

  /** Keep what was typed when it is a valid, allowed time; otherwise keep the text and say what is wrong. */
  const applyText = () => {
    if (text.trim() === '') {
      if (value) onCommit(null);
      setText('');
      setError(null);
    } else if (text !== shown) {
      const sec = fromText(text);
      if (sec !== null) commitSec(sec);
      else setError(problem(text));
    } else setError(null);
  };
  const applyRef = useRef(applyText);
  applyRef.current = applyText;

  const finish = useCallback(() => {
    setOpen(false);
    applyRef.current();
  }, []);

  const choose = (sec: number | null) => {
    if (sec === null) return;
    smooth.current = true;
    setDraft(sec);
    setText(formatTime(sec, fmt));
  };

  const confirm = (sec: number | null) => {
    if (sec === null) return;
    commitSec(sec);
    setOpen(false);
  };

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place, columns.length]);

  // scroll every column so its chosen item sits at the top
  useLayoutEffect(() => {
    if (!open) return;
    listRefs.current.forEach((ul) => {
      const li = ul?.querySelector<HTMLElement>('[data-on]');
      if (!ul || !li) return;
      const top = li.offsetTop - 4;
      if (Math.abs(ul.scrollTop - top) < 1) return;
      const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (typeof ul.scrollTo === 'function') ul.scrollTo({ top, behavior: smooth.current && !reduce ? 'smooth' : 'auto' });
      else ul.scrollTop = top;
    });
  });

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node | null;
      if (!anchorRef?.current?.contains(t) && !inputRef.current?.contains(t) && !panelRef.current?.contains(t)) finish();
    };
    const onMove = (e: Event) => {
      if (!panelRef.current?.contains(e.target as Node | null)) place();
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', onMove, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, finish, place, anchorRef, inputRef]);

  const onText = (e: ChangeEvent<HTMLInputElement>) => {
    const t = e.target.value;
    setText(t);
    setError(null);
    const sec = fromText(t);
    if (sec !== null) setDraft(sec);
    if (!open && !readOnly) openPanel();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (readOnly) return;
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault();
        openPanel();
      }
      return;
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const items = columns[activeCol].items;
      const from = activeIndex < 0 ? 0 : activeIndex;
      const j = nextEnabled(items.length, from, e.key === 'ArrowUp' ? -1 : 1, (i) => items[i].off);
      choose(items[j].off ? null : items[j].to());
    } else if (e.key === 'Home' || e.key === 'End' || e.key === 'PageUp' || e.key === 'PageDown') {
      // Home / End: first / last item of the column; PageUp / PageDown: 5 items (no wrapping)
      e.preventDefault();
      const items = columns[activeCol].items;
      const from = activeIndex < 0 ? 0 : activeIndex;
      const back = e.key === 'Home' || e.key === 'PageUp';
      const target = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : Math.max(0, Math.min(items.length - 1, from + (back ? -5 : 5)));
      // the nearest enabled item from the target, inward
      let j = target;
      while (j >= 0 && j < items.length && items[j].off) j += back ? 1 : -1;
      if (j >= 0 && j < items.length) choose(items[j].to());
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      setCol(Math.max(0, Math.min(columns.length - 1, activeCol + (e.key === 'ArrowLeft' ? -1 : 1))));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (text.trim() === '') {
        if (value) onCommit(null);
        setOpen(false);
      } else if (text !== formatTime(cursor, fmt) && text !== shown && fromText(text) === null) {
        // a typed text that is not an allowed time: keep it and say why
        setError(problem(text));
      } else {
        const typed = text !== formatTime(cursor, fmt) ? fromText(text) : null;
        confirm(typed ?? cursor);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
      setText(shown);
      setError(null);
    } else if (e.key === 'Tab') {
      finish();
    }
  };

  // While open, the popup keeps focus in the input and outside clicks call finish(); this covers a closed popup.
  const onBlur = () => !open && applyText();

  const now = snapTime(nowSeconds(), steps);
  // the cell part's class / style once per render, not per cell
  const cellBase = slot.cls('cell', '');
  const cellStyle = slot.sty('cell');
  const cellSlot = slot('cell')['data-slot'];
  const cellClass = (...classes: ClassValue[]): { 'data-slot': string; className: string; style: CSSProperties | undefined } => ({ 'data-slot': cellSlot, className: cellBase ? tw(cx(...classes), cellBase) : cx(...classes), style: cellStyle });

  return (

    <>
      <input
        ref={inputRef}
        id={id}
        value={text}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        autoComplete="off"
        inputMode="numeric"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={open ? panelId : undefined}
        aria-activedescendant={open && activeIndex >= 0 ? optionId(activeCol, activeIndex) : undefined}
        aria-invalid={ownInvalid || !!error || undefined}
        aria-describedby={describedBy(ownDescribedBy, item.describedBy, error && errorId)}
        {...rest}
        onChange={onText}
        onClick={openPanel}
        onKeyDown={(e) => {
          onKeyDown(e);
          onKeyDownProp?.(e);
        }}
        onBlur={(e) => {
          onBlur();
          onBlurProp?.(e);
        }}
        {...slot('input', cx(innerInput, 'tabular-nums', className))}
      />

      {open &&
        createPortal(
          <div
            data-popup
            id={panelId}
            ref={panelRef}
            role="dialog"
            aria-label={texts.selectTime}
            onMouseDown={(e) => e.preventDefault()} // keep focus in the input
            {...slot(
              'popup',
              'z-[1050] rounded-md border border-line bg-surface text-sm text-ink shadow-lg dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark',
              { position: 'fixed', top: pos?.top ?? 0, left: pos?.left ?? 0, visibility: pos ? 'visible' : 'hidden' }
            )}
          >
            <div {...slot('columns', 'flex divide-x divide-line dark:divide-line-dark')}>
              {columns.map((c, ci) => (
                <div key={c.key} {...slot('column', cx('flex flex-col', c.key === 'p' ? 'w-16' : 'w-14'))}>
                  <span id={`${uid}-h${ci}`} {...slot('column-title', 'border-b border-line px-1 py-1 text-center text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65')}>
                    {c.label}
                  </span>
                  <ul
                    ref={(el) => {
                      listRefs.current[ci] = el;
                    }}
                    role="listbox"
                    aria-labelledby={`${uid}-h${ci}`}
                    className="relative h-56 overflow-y-auto p-1 [scrollbar-width:thin] after:block after:h-48"
                  >
                    {c.items.map((it, i) => (
                      <li
                        key={it.key}
                        id={optionId(ci, i)}
                        role="option"
                        data-on={it.on || undefined}
                        aria-selected={it.on && picked}
                        aria-disabled={it.off || undefined}
                        onClick={() => {
                          if (it.off) return;
                          setCol(ci);
                          choose(it.to());
                        }}
                        {...cellClass(
                          'flex h-7 items-center justify-center rounded tabular-nums [@media(pointer:coarse)]:h-10',
                          it.off
                            ? 'cursor-not-allowed text-ink/25 dark:text-ink-dark/25'
                            : it.on && picked
                              ? 'cursor-pointer bg-primary/10 font-medium text-primary-strong dark:bg-primary/25 dark:text-primary-light'
                              : 'cursor-pointer hover:bg-black/5 dark:hover:bg-white/10',
                          // keyboard position: a ring on the item the arrow keys are on
                          ci === activeCol && it.on && !it.off && 'ring-2 ring-primary/40 ring-inset',
                          ci === activeCol && it.on && !picked && !it.off && 'bg-black/5 dark:bg-white/10'
                        )}
                      >
                        {it.text}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            {renderExtraFooter && <div {...slot('extra', 'border-t border-line px-2 py-1.5 dark:border-line-dark')}>{renderExtraFooter()}</div>}
            <div {...slot('footer', 'flex items-center justify-between gap-2 border-t border-line px-2 py-1.5 dark:border-line-dark')}>
              <button
                type="button"
                disabled={!okTime(now)}
                onClick={() => confirm(now)}
                {...slot(
                  'now',
                  'cursor-pointer rounded px-2 py-0.5 text-primary-strong hover:bg-primary/10 disabled:cursor-not-allowed disabled:text-ink/30 disabled:hover:bg-transparent dark:text-primary-light dark:disabled:text-ink-dark/30'
                )}
              >
                {texts.now}
              </button>
              <button
                type="button"
                disabled={draft === null && fromText(text) === null}
                onClick={() => confirm(draft ?? fromText(text))}
                {...slot('ok', 'cursor-pointer rounded bg-primary px-2.5 py-0.5 font-medium text-white hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40')}
              >
                {texts.ok}
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
