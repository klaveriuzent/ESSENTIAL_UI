import { useId, useState } from 'react';
import { setProgressAt } from '@klaveriuzent/essential-ui-core/Chart/sCurveSchedule.js';
import type { ScheduleItem, SchedulePeriod } from '@klaveriuzent/essential-ui-core/Chart/sCurveSchedule.js';
import Modal from '../Modal/Modal.tsx';
import InputNumber from '../InputNumber/InputNumber.tsx';
import Select from '../Select/Select.tsx';

/** Texts of the editor (part of the SCurveSchedule locale). */
export interface ScheduleEditorTexts {
  edit: (name: string) => string;
  weight: string;
  value: string;
  startPeriod: string;
  endPeriod: string;
  progressAt: string;
  save: string;
  cancel: string;
  /** Name of the progress field. @default progressAt */
  progress?: string;
  /** Total weight line under the weight field when the total is not 100%. */
  weightTotal?: (total: string) => string;
  /** Error when the end period is before the start. */
  endBeforeStart?: string;
  /** Error when the progress is below the period before. */
  progressBelow?: (min: string) => string;
  /** Error when the progress is above a later period. */
  progressAbove?: (max: string) => string;
}

/** The progress (%) an item has at the end of a period: its own number there, else the last one before it. */
export function progressAt(item: ScheduleItem, index: number): number | null {
  let last: number | null = null;
  for (let i = 0; i <= index && i < (item.progress?.length ?? 0); i++) {
    const v = item.progress![i];
    if (v !== null && v !== undefined && Number.isFinite(Number(v))) last = Number(v);
  }
  return last;
}

/** The bounds the progress at a period must stay in: not below the period before, not above a later number. */
export function progressBounds(item: ScheduleItem, index: number): { min: number; max: number } {
  const min = index > 0 ? (progressAt(item, index - 1) ?? 0) : 0;
  let max = 100;
  for (let i = index + 1; i < (item.progress?.length ?? 0); i++) {
    const v = item.progress![i];
    if (v !== null && v !== undefined && Number.isFinite(Number(v))) {
      max = Math.min(max, Number(v));
      break;
    }
  }
  return { min, max: Math.max(min, max) };
}

/**
 * The dialog that edits one work item: its weight (or value), the periods it starts and ends in, and its
 * progress at the end of a chosen period. Mounted while open, so it starts from the item every time.
 */
export default function ScheduleEditor({
  item,
  periods,
  period,
  withValue,
  periodLabel,
  texts,
  otherWeight,
  format = String,
  onSave,
  onCancel,
}: {
  item: ScheduleItem;
  periods: readonly SchedulePeriod[];
  /** The period picked first for the progress. */
  period: number;
  withValue: boolean;
  periodLabel: (p: SchedulePeriod) => string;
  texts: ScheduleEditorTexts;
  /** Sum of the weights of the other items: with it, a total that is not 100% shows under the weight field. */
  otherWeight?: number;
  /** Format of the numbers in the messages. */
  format?: (v: number) => string;
  onSave: (next: ScheduleItem) => void;
  onCancel: () => void;
}) {
  const id = useId();
  const own = !!item.plan?.length; // its own split per period: the dates do not apply
  const indexOf = (d: Date | string | undefined, end: boolean) => {
    if (d === undefined) return -1;
    const iso = typeof d === 'string' ? d.slice(0, 10) : d.toISOString().slice(0, 10);
    const i = periods.findIndex((p) => p.start <= iso && p.end >= iso);
    if (i >= 0) return i;
    // outside the table: the nearest end
    return iso < (periods[0]?.start ?? '') ? 0 : end ? periods.length - 1 : 0;
  };
  const [amount, setAmount] = useState<number | null>(withValue ? (item.value ?? null) : (item.weight ?? null));
  const [from, setFrom] = useState(() => Math.max(0, indexOf(item.start, false)));
  const [to, setTo] = useState(() => Math.max(0, indexOf(item.end ?? item.start, true)));
  const [at, setAt] = useState(period);
  const [percent, setPercent] = useState<number | null>(() => progressAt(item, period));
  const [touched, setTouched] = useState(false);
  const options = periods.map((p) => ({ value: p.index, label: periodLabel(p) }));
  // checks: the end not before the start, the progress between the period before and a later number
  const datesWrong = !own && periods.length > 0 && to < from;
  const bounds = progressBounds(item, at);
  const progressWrong = touched && percent !== null ? (percent < bounds.min - 1e-9 ? 'below' : percent > bounds.max + 1e-9 ? 'above' : null) : null;
  const endError = datesWrong ? (texts.endBeforeStart ?? 'The end period is before the start period') : null;
  const progressError =
    progressWrong === 'below'
      ? (texts.progressBelow?.(format(bounds.min)) ?? `At least ${format(bounds.min)}% (the period before)`)
      : progressWrong === 'above'
        ? (texts.progressAbove?.(format(bounds.max)) ?? `At most ${format(bounds.max)}% (a later period)`)
        : null;
  // the weight total after this edit (only weights: values always make 100%)
  const total = !withValue && otherWeight !== undefined ? otherWeight + (amount ?? 0) : null;
  const totalNote = total !== null && Math.abs(total - 100) > 1e-6 ? (texts.weightTotal?.(format(total)) ?? `Total weight ${format(total)}% (should be 100%)`) : null;

  const save = () => {
    if (endError || progressError) {
      // the first wrong field takes the focus
      const first = document.getElementById(endError ? `${id}-to-field` : `${id}-percent`);
      (first?.querySelector<HTMLElement>('input,[tabindex="0"],[role="combobox"]') ?? first)?.focus();
      return;
    }
    let next: ScheduleItem = { ...item };
    if (withValue) next.value = amount ?? undefined;
    else next.weight = amount ?? undefined;
    if (!own && periods.length) {
      next = { ...next, start: periods[from].start, end: periods[to].end };
    }
    if (touched) next.progress = setProgressAt(item.progress, at, percent);
    onSave(next);
  };

  const field = 'grid gap-1 text-sm';
  const errorText = 'text-xs text-danger-strong dark:text-danger-light';
  return (
    <Modal open title={texts.edit(item.name)} okText={texts.save} cancelText={texts.cancel} onOk={save} onCancel={onCancel} width={420}>
      <div className="grid gap-4">
        <label className={field} htmlFor={`${id}-amount`}>
          {withValue ? texts.value : texts.weight}
          <InputNumber
            id={`${id}-amount`}
            value={amount}
            min={0}
            max={withValue ? undefined : 100}
            onChange={setAmount}
            className="w-full"
            aria-describedby={totalNote ? `${id}-total` : undefined}
          />
        </label>
        {totalNote && (
          <p id={`${id}-total`} className="-mt-3 text-xs text-ink/70 dark:text-ink-dark/70">
            {totalNote}
          </p>
        )}
        {!own && (
          <div className="grid grid-cols-2 gap-3">
            <div className={field}>
              <span id={`${id}-from`}>{texts.startPeriod}</span>
              <Select aria-labelledby={`${id}-from`} options={options} value={from} onChange={(v) => setFrom(Number(v))} />
            </div>
            <div className={field} id={`${id}-to-field`}>
              <span id={`${id}-to`}>{texts.endPeriod}</span>
              <Select
                aria-labelledby={`${id}-to`}
                aria-describedby={endError ? `${id}-to-error` : undefined}
                aria-invalid={endError ? true : undefined}
                status={endError ? 'error' : undefined}
                options={options}
                value={to}
                onChange={(v) => setTo(Number(v))}
              />
            </div>
            {endError && (
              <p id={`${id}-to-error`} className={`col-span-2 -mt-2 ${errorText}`}>
                {endError}
              </p>
            )}
          </div>
        )}
        <div className={field}>
          <span id={`${id}-at`}>{texts.progressAt}</span>
          <div className="grid grid-cols-[1fr_8rem] gap-3">
            <Select
              aria-labelledby={`${id}-at`}
              options={options}
              value={at}
              onChange={(v) => {
                setAt(Number(v));
                if (!touched) setPercent(progressAt(item, Number(v)));
              }}
            />
            <InputNumber
              id={`${id}-percent`}
              aria-label={texts.progress ?? texts.progressAt}
              aria-describedby={progressError ? `${id}-percent-error` : undefined}
              status={progressError ? 'error' : undefined}
              value={percent}
              min={0}
              max={100}
              controls={false}
              addonAfter="%"
              onChange={(v) => {
                setPercent(v);
                setTouched(true);
              }}
            />
          </div>
          {progressError && (
            <p id={`${id}-percent-error`} className={errorText}>
              {progressError}
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
