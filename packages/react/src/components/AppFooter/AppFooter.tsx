import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { HTMLAttributes, ReactNode } from 'react';

/** Parts of an AppFooter (classNames / styles keys; data-slot="app-footer-<part>"). */
export type AppFooterPart = 'root' | 'content' | 'extra';

export interface AppFooterProps extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'style' | 'children'>, PartProps<AppFooterPart> {
  /** Left content, e.g. copyright */
  children?: ReactNode;
  /** Right content; moves below the left content when the row is too narrow */
  extra?: ReactNode;
}

/**
 * Page footer.
 * @param children left content (e.g. copyright)
 * @param extra    right content; wraps below on narrow screens (same name as Card `extra`)
 * @param {object} classNames / styles   class / style per part: root, content, extra
 *                                       (parts carry data-slot="app-footer-<part>")
 * Defaults can come from <ConfigProvider components={{ AppFooter: {...} }}>.
 */
export default function AppFooter(props: AppFooterProps) {
  const { children, extra, className, style, classNames, styles, ...rest } = useComponentProps('AppFooter', props);
  const slot = slots('app-footer', { className, style, classNames, styles });
  return (
    <footer
      {...rest}
      {...slot('root', 'flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line bg-surface p-4 text-ink/75 dark:border-line-dark dark:bg-surface-dark dark:text-ink-dark/75')}
    >
      <div {...slot('content')}>{children}</div>
      {extra != null && extra !== false && extra !== '' && <div {...slot('extra')}>{extra}</div>}
    </footer>
  );
}
