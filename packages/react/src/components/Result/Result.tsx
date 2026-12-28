import { CircleAlert, CircleCheck, CircleX, Info, Lock, SearchX, ServerCrash } from '../../lib/icons.tsx';
import { createElement, useEffect, useId, useRef } from 'react';
import { PADDING, cx, unless } from '@klaveriuzent/essential-ui-core/cx.js';
import { useIcons } from '../ConfigProvider/icons.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, ReactNode } from 'react';

/** Parts of a Result (classNames / styles keys; data-slot="result-<part>"). */
export type ResultPart = 'root' | 'image' | 'icon' | 'code' | 'title' | 'subtitle' | 'extra' | 'content';

/** Result type: a message status or an HTTP-style page. */
export type ResultStatus = 'success' | 'error' | 'info' | 'warning' | '403' | '404' | '500' | 403 | 404 | 500;

export interface ResultProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'title'>, PartProps<ResultPart> {
  /** Result type. @default 'info' */
  status?: ResultStatus;
  /** Title, shown as a heading. On 403 / 404 / 500 a plain-language locale title is used when it is left out. */
  title?: ReactNode;
  /** Heading level of the title. @default 2 */
  titleLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Explanation below the title. On 403 / 404 / 500 a locale text is used when it is left out. */
  subTitle?: ReactNode;
  /** Move focus to the title when the Result appears (e.g. after it replaces a form), so screen readers read it at once. @default false */
  autoFocus?: boolean;
  /** Actions, e.g. buttons */
  extra?: ReactNode;
  /** Custom icon; on 403/404/500 it replaces the badge on the number */
  icon?: ReactNode;
  /** Extra details in a grey box */
  children?: ReactNode;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Result'>;
}

const DEFAULT_LOCALE = {
  // screen reader status read before the title, so the status does not rely on the icon color
  success: 'Success',
  error: 'Failed',
  info: 'Information',
  warning: 'Warning',
  code: (code: string) => `Error ${code}`,
  // default title and explanation of the 403 / 404 / 500 pages when none is given
  title403: 'You do not have access to this page',
  subTitle403: 'Ask your administrator for access if you need this page.',
  title404: 'Page not found',
  subTitle404: 'The address may be mistyped, or the page was moved or removed.',
  title500: 'Something went wrong on our side',
  subTitle500: 'This is not your fault. Please try again in a moment.',
};


// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, CircleCheck, CircleX, Info, Lock, SearchX, ServerCrash };
/** Built-in icon name per status. */
const STATUS_ICONS: Partial<Record<string, keyof typeof ICONS>> = { success: 'CircleCheck', error: 'CircleX', info: 'Info', warning: 'CircleAlert' };
/** The tinted square behind the icon, per status (a custom icon uses the info tone unless status says otherwise). */
const TILES: Partial<Record<string, string>> = {
  success: 'bg-success/10 text-success-strong dark:text-success-light',
  error: 'bg-danger/10 text-danger-strong dark:text-danger-light',
  info: 'bg-primary/10 text-primary-strong dark:text-primary-light',
  // the darker warning text color keeps the icon readable on the light yellow tile
  warning: 'bg-warning/15 text-[var(--fg-warning)]',
};

/**
 * Picture for the HTTP-style statuses: the code in large faint type, with an icon badge taking the
 * place of the middle digit. Opaque colors, so the digit behind never shows through.
 */
const PICTURES: Partial<Record<string, { icon: keyof typeof ICONS; tone: string }>> = {
  403: { icon: 'Lock', tone: 'bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-warning' },
  404: { icon: 'SearchX', tone: 'bg-blue-50 text-primary dark:text-primary-light dark:bg-blue-950' },
  500: { icon: 'ServerCrash', tone: 'bg-red-50 text-danger dark:text-danger-light dark:bg-red-950' },
};

function CodePicture({ code, icon, slot }: { code: string; icon: ReactNode; slot: Slot<ResultPart> }) {
  const icons = useIcons(ICONS);
  const p = PICTURES[code];
  if (!p) return null;
  return (
    <div className="relative mx-auto flex w-fit items-center justify-center" aria-hidden="true">
      <span {...slot('code', 'text-[96px] leading-none font-bold tracking-tight text-ink/10 select-none dark:text-ink-dark/10')}>{code}</span>
      <span {...slot('icon', cx('absolute flex size-20 items-center justify-center rounded-3xl [&_svg]:size-10', p.tone))}>{icon ?? createElement(icons[p.icon])}</span>
    </div>
  );
}

/**
 * Result of an action or a page-level state: success page, 403 / 404 / 500 pages, ...
 *
 * @param {'success'|'error'|'info'|'warning'|'403'|'404'|'500'} status   default 'info'
 * @param {React.ReactNode} title      heading; 403 / 404 / 500 fall back to a locale title
 * @param {1|2|3|4|5|6} titleLevel     heading level of the title (default 2)
 * @param {React.ReactNode} subTitle   403 / 404 / 500 fall back to a locale explanation
 * @param {boolean} autoFocus          focus the title when the Result appears
 * @param {React.ReactNode} extra      actions, e.g. buttons
 * @param {React.ReactNode} icon       custom icon; for 403 / 404 / 500 it replaces the badge on the code
 * @param {React.ReactNode} children   extra content in a grey box, e.g. error details
 * @param {object} classNames / styles  class / style per part: root, image, icon, code, title, subtitle, extra,
 *                                      content (parts carry data-slot="result-<part>")
 * Defaults for every Result can come from <ConfigProvider components={{ Result: {...} }}>.
 * The title and explanation sit in a live region (role="alert" for error / 500, role="status" otherwise), so a
 * Result that replaces a form is read out without moving focus; with autoFocus the focus moves to the title instead.
 */
export default function Result(props: ResultProps) {
  const {
    status = 'info',
    title: titleProp,
    titleLevel = 2,
    subTitle: subTitleProp,
    autoFocus = false,
    extra,
    icon,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest
  } = useComponentProps('Result', props);
  const slot = slots('result', { className, style, classNames, styles });
  const locale = useComponentLocale('Result', DEFAULT_LOCALE, localeProp);
  // any padding class of the user drops the whole default padding, the sm: one included
  const pad = unless(cx(classNames?.root, className), 'px-4 py-12 sm:px-8', PADDING);
  const icons = useIcons(ICONS);
  const code = String(status);
  const hasPicture = PICTURES[code] !== undefined;
  const texts = locale as unknown as Record<string, ReactNode>;
  const title = titleProp === undefined && hasPicture ? texts[`title${code}`] : titleProp;
  const subTitle = subTitleProp === undefined && hasPicture ? texts[`subTitle${code}`] : subTitleProp;
  const statusText = hasPicture ? locale.code(code) : (texts[code] ?? locale.info);
  const level = Math.min(6, Math.max(1, Math.round(Number(titleLevel)) || 2));
  const subTitleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (autoFocus) titleRef.current?.focus();
  }, [autoFocus]);
  // focus already makes screen readers read the title; a live region on top would read it twice.
  // An own role on the root also turns the inner live region off.
  const liveRole = autoFocus || rest.role ? undefined : code === 'error' || code === '500' ? 'alert' : 'status';
  return (
    <div {...rest} {...slot('root', cx(pad, 'text-center text-ink dark:text-ink-dark'))}>
      <div {...slot('image', 'mb-6')}>
        {hasPicture ? (
          <CodePicture code={code} icon={icon} slot={slot} />
        ) : (
          <span aria-hidden="true" {...slot('icon', cx('inline-flex size-16 items-center justify-center rounded-2xl [&_svg]:size-8', TILES[code] ?? TILES.info))}>
            {icon ?? createElement(icons[STATUS_ICONS[code] ?? 'Info'])}
          </span>
        )}
      </div>
      <div role={liveRole}>
        {createElement(
          `h${level}`,
          {
            ref: titleRef,
            tabIndex: autoFocus ? -1 : undefined,
            'aria-describedby': autoFocus && subTitle ? subTitleId : undefined,
            ...slot('title', 'text-xl leading-snug font-semibold focus:outline-none'),
          },
          <span className="sr-only">
            {statusText}
            {title ? ': ' : ''}
          </span>,
          title
        )}
        {subTitle && (
          <div id={subTitleId} {...slot('subtitle', 'mx-auto mt-2 max-w-lg text-sm text-ink/65 dark:text-ink-dark/65')}>
            {subTitle}
          </div>
        )}
      </div>
      {extra && <div {...slot('extra', 'mt-6 flex flex-wrap items-center justify-center gap-2')}>{extra}</div>}
      {children && (
        // rounded wrapper clips the scrollbar of the inner scroller (see Select for the reason)
        <div {...slot('content', 'mt-6 overflow-hidden rounded-md bg-page text-left text-sm dark:bg-page-dark')}>
          <div className="overflow-auto px-4 py-6 break-words [scrollbar-width:thin] sm:px-10">{children}</div>
        </div>
      )}
    </div>
  );
}
