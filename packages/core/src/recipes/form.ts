/*
 * Form look, shared by every framework layer: the classes of a Form and of each Form.Item part
 * (label column, label, required mark, field column, help and extra text) for the three layouts.
 * Horizontal: the label column and the field column side by side from the sm breakpoint (a 24-column
 * span or a fixed label width); on phones the label sits above the field.
 */
import { cx } from '../cx.ts';

/** Label placement of a Form. */
export type FormLayout = 'horizontal' | 'vertical' | 'inline';

/** Status shown by a Form.Item (its help text color, the feedback icon). */
export type FormItemStatus = 'success' | 'warning' | 'error' | 'validating';

/** A CSS variable style ({ '--col': '25%' }). */
export type FormVarStyle = Record<`--${string}`, string>;

/** Fixed classes of the Form.Item parts. */
export const FORM_PARTS = {
  /** the <label> */
  label: 'text-sm font-medium text-ink/85 dark:text-ink-dark/85',
  /** the * after the label of a required field */
  required: 'ml-0.5 text-danger dark:text-danger-light',
  /** "(optional)" after the label (requiredMark 'optional') */
  optional: 'ml-1 font-normal text-ink/65 dark:text-ink-dark/65',
  /** the box around the field */
  control: 'flex min-h-8 items-center',
  /** the hint below the help text */
  extra: 'mt-1 text-sm text-ink/65 dark:text-ink-dark/65',
  /** the question mark after the label that shows the item's tooltip */
  tooltip: 'ml-1 inline-flex size-4 cursor-help items-center align-[-2px] text-ink/45 hover:text-ink/85 dark:text-ink-dark/45 dark:hover:text-ink-dark/85',
  /** a help line shown together with error lines: stays neutral */
  helpLine: 'text-ink/65 dark:text-ink-dark/65',
  /** "Fields marked * are required" at the top of the form */
  requiredHint: 'mb-4 text-sm text-ink/65 dark:text-ink-dark/65',
  /** the list of links in the error summary */
  summaryList: 'mt-1 list-disc space-y-0.5 pl-5',
  /** one link of the error summary */
  summaryLink: 'underline underline-offset-2 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current',
  /** the notice after a reset (with Undo) */
  notice: 'mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink/85 dark:text-ink-dark/85',
};

/** Root of a Form: inline lays the items out in a wrapping row. */
export const formRootClass = (layout: FormLayout = 'horizontal'): string => cx(layout === 'inline' && 'flex flex-wrap items-start gap-x-4');

/** The color of a Form.Item's help / error text. */
export const formHelpClass = (status?: FormItemStatus | '' | null): string =>
  cx('mt-1 text-sm', status === 'error' ? 'text-danger dark:text-danger-light' : status === 'warning' ? 'text-amber-600' : 'text-ink/65 dark:text-ink-dark/65');

/** The status icon after the field (hasFeedback). */
export const formFeedbackClass = (status: FormItemStatus): string =>
  cx(
    'ml-2 size-4 shrink-0',
    status === 'error' ? 'text-danger dark:text-danger-light' : status === 'warning' ? 'text-amber-600' : status === 'success' ? 'text-success dark:text-success-light' : 'animate-spin text-primary'
  );

/** Options of formItemLook(). */
export interface FormItemLookOptions {
  layout?: FormLayout;
  /** label column span (out of 24) */
  labelSpan?: number;
  /** field column span (out of 24) */
  wrapperSpan?: number;
  /** label width (number = px, or a CSS length); horizontal layout only, replaces labelSpan */
  labelWidth?: number | string | null;
  labelAlign?: 'left' | 'right';
}

/** Classes and styles of a Form.Item's parts. */
export interface FormItemLook {
  root: string;
  labelCol: string;
  labelColStyle: FormVarStyle | undefined;
  /**
   * The empty cell that keeps the field in its column when the item has no label (horizontal layout
   * with a label width or span); '' when there is none.
   */
  spacer: string;
  wrapper: string;
  wrapperStyle: FormVarStyle | undefined;
}

const spanStyle = (span: number | undefined): FormVarStyle | undefined => (span ? { '--col': `${(span / 24) * 100}%` } : undefined);
const spanClass = (span: number | undefined) => span && 'sm:flex-none sm:basis-(--col) sm:max-w-(--col)';

/** The classes of a Form.Item for its layout, columns and label width. */
export function formItemLook({ layout = 'horizontal', labelSpan, wrapperSpan, labelWidth, labelAlign = 'left' }: FormItemLookOptions = {}): FormItemLook {
  const horizontal = layout === 'horizontal';
  const inline = layout === 'inline';
  const width = horizontal ? labelWidth : undefined;
  const hasWidth = width !== undefined && width !== null;
  const labelColStyle: FormVarStyle | undefined = hasWidth ? { '--label-w': typeof width === 'number' ? `${width}px` : width } : horizontal ? spanStyle(labelSpan) : undefined;
  const labelColWidth = hasWidth ? 'sm:flex-none sm:w-(--label-w)' : spanClass(labelSpan);
  return {
    root: cx(inline ? 'mb-4' : 'mb-5', inline && 'flex items-start', horizontal && 'flex flex-wrap items-start'),
    labelCol: cx(
      horizontal ? cx('w-full min-h-8 py-1.5 sm:pr-3', !hasWidth && 'sm:w-auto', labelColWidth) : inline ? 'min-h-8 py-1.5' : 'pb-1.5',
      horizontal && labelAlign === 'right' && 'sm:text-right',
      inline && 'pr-2'
    ),
    labelColStyle,
    spacer: horizontal && (hasWidth || labelSpan) ? cx('hidden sm:block', labelColWidth) : '',
    wrapper: cx(horizontal && cx('w-full min-w-0 basis-full sm:w-auto', wrapperSpan && !hasWidth ? spanClass(wrapperSpan) : 'sm:flex-1 sm:basis-0')),
    wrapperStyle: horizontal && !hasWidth ? spanStyle(wrapperSpan) : undefined,
  };
}
