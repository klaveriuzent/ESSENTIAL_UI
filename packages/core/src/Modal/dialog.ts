/*
 * Dialog behaviour shared by the Modal of every framework layer: where focus goes when a dialog opens,
 * the text shown when an OK action fails, and which close requests ask before unsaved changes are lost.
 */

/** What asked a modal to close without OK: the Cancel button, the close button, a click on the mask, or Esc. */
export type ModalCancelTrigger = 'cancel' | 'close' | 'mask' | 'escape';

// fields a person types into or picks from: the first one gets focus when a dialog opens
const FIELDS = [
  'input:not([disabled]):not([type="hidden"]):not([readonly])',
  'select:not([disabled])',
  'textarea:not([disabled]):not([readonly])',
  '[contenteditable="true"]',
  '[role="combobox"]',
  '[role="textbox"]:not([aria-disabled="true"])',
  '[role="spinbutton"]:not([aria-disabled="true"])',
].join(',');

// a field that opens a list or a panel when it gets focus: focus stays on the dialog instead
const opensPopup = (el: HTMLElement): boolean => el.getAttribute('role') === 'combobox' || el.hasAttribute('aria-haspopup');

const focusTo = (el: HTMLElement): boolean => {
  el.focus({ preventScroll: true });
  return el.ownerDocument.activeElement === el;
};

/**
 * Moves focus to the first field inside `body` when the dialog opens. Focus that is already inside
 * `body` (an autofocus field) stays. When the first field opens a list on focus (a select, a date
 * picker), focus is left on the dialog panel. Returns true when focus is inside `body` afterwards.
 */
export function focusFirstField(body: HTMLElement | null | undefined): boolean {
  if (!body) return false;
  const active = body.ownerDocument.activeElement;
  if (active && active !== body && body.contains(active)) return true;
  for (const el of body.querySelectorAll<HTMLElement>(FIELDS)) {
    if (el.tabIndex < 0 || el.closest('[hidden],[inert],[aria-hidden="true"]')) continue;
    if (opensPopup(el)) return false;
    if (focusTo(el)) return true;
  }
  return false;
}

/** Focuses `el` when it can take focus; true when it did. */
export function focusElement(el: HTMLElement | null | undefined): boolean {
  return !!el && el.isConnected && focusTo(el);
}

/**
 * The text shown in a dialog when its OK action fails: the error's own message when it has one,
 * otherwise `fallback` (the locale's "try again" text).
 */
export function failureText(error: unknown, fallback: string): string {
  if (typeof error === 'string' && error.trim()) return error;
  const message = error && typeof error === 'object' ? (error as { message?: unknown }).message : undefined;
  return typeof message === 'string' && message.trim() ? message : fallback;
}

/**
 * How a close request is handled while a modal holds unsaved changes (`dirty`): 'ignore' for a click
 * on the mask (an easy slip that must not lose the input), 'ask' for Cancel, the close button and Esc
 * (a question "Discard changes?" comes first), 'close' when nothing is unsaved.
 */
export function dirtyCloseAction(dirty: boolean | undefined, trigger: ModalCancelTrigger): 'close' | 'ask' | 'ignore' {
  if (!dirty) return 'close';
  return trigger === 'mask' ? 'ignore' : 'ask';
}
