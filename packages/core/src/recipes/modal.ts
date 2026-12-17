/*
 * Modal look, shared by every framework layer: modalLook(options) gives the classes of every part of
 * the dialog (root panel, mask, wrapper, header, title, close, body, footer) and the panel's inline
 * style; the CONFIRM_* tables and confirmLook() give the look of the confirm / info / success /
 * warning / error dialogs. The React and Web Components modals both draw from this.
 */
import { cx } from '../cx.ts';

/** Close animation length in ms (the leave classes stay this long before the overlay is removed). */
export const MODAL_DURATION = 250;

/** Default stacking order of the overlay root. */
export const MODAL_Z_INDEX = 1000;

export interface ModalLookOptions {
  /** shown classes, or hidden ones (closing, and the first frame of opening so the enter animation plays) */
  visible?: boolean;
  /** vertically centered */
  centered?: boolean;
  variant?: 'sectioned' | 'classic';
  /** a title is shown */
  hasTitle?: boolean;
  /** the close button is shown */
  showClose?: boolean;
  /** the footer is hidden */
  noFooter?: boolean;
  width?: number | string;
}

/** What modalLook() returns. */
export interface ModalLook {
  root: string;
  rootStyle: { width: number | string; maxWidth: string };
  mask: string;
  wrapper: string;
  close: string;
  header: string;
  title: string;
  body: string;
  footer: string;
}

/**
 * Classes per part and the panel's inline style.
 */
export function modalLook({ visible = true, centered = false, variant = 'sectioned', hasTitle = false, showClose = true, noFooter = false, width = 520 }: ModalLookOptions = {}): ModalLook {
  const classic = variant === 'classic';
  return {
    root: cx(
      'relative mx-auto rounded-lg bg-surface',
      centered && 'my-auto',
      'text-ink shadow-xl outline-none transition-[opacity,transform,translate,scale] duration-250 ease-out dark:bg-surface-dark dark:text-ink-dark',
      visible ? 'translate-y-0 scale-100 opacity-100' : 'translate-y-4 scale-95 opacity-0'
    ),
    rootStyle: { width, maxWidth: '100%' },
    mask: cx('absolute inset-0 bg-black/45 transition-opacity duration-250', visible ? 'opacity-100' : 'opacity-0'),
    // centered uses my-auto on the panel, not items-center: a tall panel then scrolls from its top
    // instead of overflowing above the scroll box where it cannot be reached
    wrapper: cx('absolute inset-0 overflow-y-auto px-4', centered ? 'flex py-8' : 'pt-[100px] pb-8'),
    close: cx(
      'absolute flex cursor-pointer items-center justify-center text-ink/65 transition-colors hover:bg-black/5 hover:text-ink dark:text-ink-dark/65 dark:hover:bg-white/10 dark:hover:text-ink-dark',
      classic ? 'top-3.5 right-3.5 size-7 rounded' : 'top-3 right-3 size-8 rounded-md'
    ),
    header: classic ? cx('pt-5 pb-2 pl-6', showClose ? 'pr-12' : 'pr-6') : cx('border-b border-line py-4 pl-6 dark:border-line-dark', showClose ? 'pr-14' : 'pr-6'),
    title: 'text-base font-semibold',
    body: cx(
      'text-sm leading-relaxed',
      !hasTitle && showClose ? (classic ? 'pr-12 pl-6' : 'pr-14 pl-6') : 'px-6',
      classic ? cx(hasTitle ? 'pt-3' : 'pt-6', noFooter ? 'pb-6' : 'pb-3') : cx(hasTitle ? 'pt-5' : 'pt-6', noFooter ? 'pb-6' : 'pb-5')
    ),
    footer: cx('flex justify-end gap-2', classic ? 'px-6 pt-2 pb-5' : 'rounded-b-lg border-t border-line bg-page px-6 py-3 dark:border-line-dark dark:bg-page-dark'),
  };
}

/** Classes of the close icon inside the close button. */
export const MODAL_CLOSE_ICON = 'size-4';

// ---- confirm / info / success / warning / error

/** Icon name per dialog type. */
export const CONFIRM_ICONS = { confirm: 'CircleAlert', warning: 'CircleAlert', info: 'Info', success: 'CircleCheck', error: 'CircleX' } as const;

/** Tinted square behind the icon per type (classic: the icon alone, colored). */
export const CONFIRM_TONES = {
  confirm: 'bg-warning/15 text-warning',
  warning: 'bg-warning/15 text-warning',
  info: 'bg-primary/10 text-primary-strong dark:text-primary-light',
  success: 'bg-success/10 text-success-strong dark:text-success-light',
  error: 'bg-danger/10 text-danger-strong dark:text-danger-light',
};

/** Icon color per type in the classic variant. */
export const CONFIRM_TEXT = {
  confirm: 'text-warning',
  warning: 'text-warning',
  info: 'text-primary dark:text-primary-light',
  success: 'text-success dark:text-success-light',
  error: 'text-danger dark:text-danger-light',
};

/** The dialog types of CONFIRM_ICONS / CONFIRM_TONES / CONFIRM_TEXT. */
export type ConfirmType = keyof typeof CONFIRM_ICONS;

// the tables looked up by any type name (an unknown one gives undefined)
const TONE_BY_NAME: Partial<Record<string, string>> = CONFIRM_TONES;
const TEXT_BY_NAME: Partial<Record<string, string>> = CONFIRM_TEXT;

/** Default width of a confirm dialog. */
export const CONFIRM_WIDTH = 416;

/**
 * Classes of the content of a confirm dialog: the row, the icon box, the text column, the title and
 * the content.
 */
export function confirmLook({ type = 'confirm', variant = 'sectioned', hasContent = false }: { type?: ConfirmType | (string & {}); variant?: 'sectioned' | 'classic'; hasContent?: boolean } = {}): {
  row: string;
  icon: string;
  iconHidden: boolean;
  text: string;
  title: string;
  content: string;
} {
  const classic = variant === 'classic';
  return {
    row: cx('flex', classic ? 'gap-3 pt-3' : 'gap-4'),
    icon: classic
      ? cx('mt-0.5 shrink-0 [&_svg]:size-[22px]', TEXT_BY_NAME[type])
      : cx('flex size-10 shrink-0 items-center justify-center rounded-lg [&_svg]:size-5', TONE_BY_NAME[type] ?? CONFIRM_TONES.info),
    iconHidden: !classic,
    text: cx('min-w-0', !classic && 'self-center'),
    title: cx('text-base font-semibold', hasContent && (classic ? 'mb-2' : 'mb-1')),
    content: 'text-ink/80 dark:text-ink-dark/80',
  };
}
