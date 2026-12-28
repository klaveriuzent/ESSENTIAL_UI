import { CircleX } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import type { CSSProperties, MouseEvent } from 'react';
import type { PartClassNames, PartStyles, Slot } from '../ConfigProvider/componentProps.ts';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleX };

const CLEAR =
  'hidden shrink-0 cursor-pointer text-ink/65 group-hover/field:flex group-focus-within/field:flex hover:text-ink/70 dark:text-ink-dark/65 dark:hover:text-ink-dark/70 [@media(hover:none)]:flex [&_svg]:size-4';

/** The error under the field (part message). */
export const TIME_MESSAGE = 'mt-1 block text-sm text-danger dark:text-danger-light';

/** Clear button inside the field box: shown on hover / focus (always on touch screens). `slot`: the field's part helper. */
export function ClearButton({ onClick, label, slot }: { onClick: (e: MouseEvent<HTMLButtonElement>) => void; label: string; slot?: Slot<'clear'> }) {
  const { CircleX } = useIcons(ICONS);
  return (
    <button type="button" aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={onClick} {...(slot ? slot('clear', CLEAR) : { className: CLEAR })}>
      <CircleX />
    </button>
  );
}

/** Classes of the clock icon, hidden while the clear button shows. */
export const clockClass = (clearable: unknown): string =>
  clearable
    ? 'size-4 shrink-0 text-ink/65 group-hover/field:hidden group-focus-within/field:hidden dark:text-ink-dark/65 [@media(hover:none)]:hidden'
    : 'size-4 shrink-0 text-ink/65 dark:text-ink-dark/65';

/** classNames / styles with popupClassName / popupStyle merged into the popup part. */
export const withPopup = <P extends string>(
  classNames: PartClassNames<P | 'popup'> | undefined,
  styles: PartStyles<P | 'popup'> | undefined,
  popupClassName: string | undefined,
  popupStyle: CSSProperties | undefined,
): { classNames: PartClassNames<P | 'popup'> | undefined; styles: PartStyles<P | 'popup'> | undefined } => ({
  // spreading a map keyed by a generic part union loses the key type; the result has the same keys plus popup
  classNames: popupClassName ? ({ ...classNames, popup: [popupClassName, classNames?.popup].filter(Boolean).join(' ') } as PartClassNames<P | 'popup'>) : classNames,
  styles: popupStyle ? ({ ...styles, popup: { ...popupStyle, ...styles?.popup } } as PartStyles<P | 'popup'>) : styles,
});
