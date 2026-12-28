/*
 * AppHeader names for screen readers, shared by every framework layer: an icon button's name carries its
 * badge ("Notifications, 3"), since its own label hides the badge text from screen readers.
 */
import { badgeCountText, badgeHidden } from './badge.ts';

/** The badge fields the name reads. */
export interface AppHeaderBadgeInfo {
  count?: unknown;
  dot?: boolean;
  showZero?: boolean;
  overflowCount?: number;
}

/**
 * Name of a header icon button with an optional badge: the title, then the count as shown ("99+"), or
 * `newText` for a dot. A count that is not text or a number (an element) adds nothing. Undefined when
 * there is nothing to read.
 */
export function appHeaderActionLabel(title: string | undefined, badge: AppHeaderBadgeInfo | null | undefined, newText: string): string | undefined {
  let extra: string | undefined;
  if (badge && !badgeHidden({ count: badge.count, dot: badge.dot, showZero: badge.showZero })) {
    if (badge.dot) extra = newText;
    else {
      const shown = badgeCountText(badge.count, badge.overflowCount ?? 99);
      if (typeof shown === 'string' || typeof shown === 'number') extra = String(shown);
    }
  }
  const name = [title, extra].filter((s) => s !== undefined && s !== '').join(', ');
  return name || undefined;
}
