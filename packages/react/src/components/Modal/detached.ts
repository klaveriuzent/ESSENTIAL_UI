// Texts for Modal.confirm and the others, which render in their own React root outside any
// ConfigProvider: a ConfigProvider with a locale hands the Modal texts over here.
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';

let detached: ComponentLocaleProp<'Modal'> | null = null;

/** Sets the Modal texts used by Modal.confirm / info / success / warning / error (null: English defaults). */
export function setDetachedModalLocale(locale: ComponentLocaleProp<'Modal'> | null | undefined): void {
  detached = locale ?? null;
}

/** The Modal texts handed over by a ConfigProvider, or null. */
export function getDetachedModalLocale(): ComponentLocaleProp<'Modal'> | null {
  return detached;
}
