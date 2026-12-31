import { createElement, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { copyText } from '@klaveriuzent/essential-ui-core/recipes/code-block.js';
import {
  TYPOGRAPHY_CONTENT_FOCUSABLE,
  TYPOGRAPHY_COPY,
  TYPOGRAPHY_COPY_BESIDE_CUT,
  TYPOGRAPHY_COPY_FAILED,
  TYPOGRAPHY_COPY_INLINE,
  TYPOGRAPHY_COPY_FEEDBACK_MS,
  TYPOGRAPHY_DECORATION,
  TYPOGRAPHY_EXPAND,
  TYPOGRAPHY_LABELED_TYPES,
  TYPOGRAPHY_ROOT,
  TYPOGRAPHY_SR_HINT,
  copyButtonLabel,
  decorationTags,
  ellipsisLook,
  ellipsisRows,
  linkClass,
  normalizeCopyable,
  normalizeEllipsis,
  paragraphClass,
  textClass,
  titleClass,
  titleLevel,
} from '@klaveriuzent/essential-ui-core/recipes/typography.js';
import type { TitleLevel, TypographyPart, TypographyType } from '@klaveriuzent/essential-ui-core/recipes/typography.js';
import { Check, CircleAlert, Copy } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import Tooltip from '../Tooltip/Tooltip.tsx';
import type { AnchorHTMLAttributes, CSSProperties, HTMLAttributes, KeyboardEvent, MouseEvent, ReactNode } from 'react';

export type { TitleLevel, TypographyPart, TypographyType };

const DEFAULT_LOCALE = {
  copy: 'Copy',
  copied: 'Copied',
  copyFailed: 'Could not copy',
  newTab: 'Opens in a new tab',
  expand: 'more',
  collapse: 'less',
  deleted: 'deleted:',
  marked: 'highlighted:',
  successLabel: 'Success:',
  warningLabel: 'Warning:',
  dangerLabel: 'Important:',
  disabledLabel: 'Unavailable:',
};

const ICONS = { Check, CircleAlert, Copy };

/** Marks text only screen readers hear, so copying leaves it out. */
const SR_HINT_ATTR = 'data-typography-sr';

/** The text of an element without the screen-reader-only hints. */
function visibleText(el: HTMLElement | null): string {
  if (!el) return '';
  if (!el.querySelector(`[${SR_HINT_ATTR}]`)) return el.textContent ?? '';
  const clone = el.cloneNode(true) as HTMLElement;
  clone.querySelectorAll(`[${SR_HINT_ATTR}]`).forEach((n) => n.remove());
  return clone.textContent ?? '';
}

/** The plain text of React children (strings and numbers, also nested in elements). */
function nodeText(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(nodeText).join('');
  if (typeof node === 'object' && 'props' in node) return nodeText((node.props as { children?: ReactNode }).children);
  return '';
}

/** Copy button settings (copyable={...}). */
export interface TypographyCopyable {
  /** Text to copy. @default the text shown */
  text?: string | (() => string | Promise<string>);
  /** Called after copying. */
  onCopy?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** Button icons: [before, after copying]. */
  icon?: [ReactNode, ReactNode];
  /** Tooltips: [before, after copying]; false for none. @default [locale.copy, locale.copied] */
  tooltips?: false | [ReactNode, ReactNode];
}

/** Ellipsis settings of Paragraph and Title (ellipsis={...}). */
export interface TypographyEllipsis {
  /** Lines shown before the cut. @default 1 */
  rows?: number;
  /** A "more" button opens the full text; 'collapsible' also adds "less" to close it again. */
  expandable?: boolean | 'collapsible';
  /** The text is open (controlled). */
  expanded?: boolean;
  /** Text of the button: a node, or a function of the open state. @default locale.expand / locale.collapse */
  symbol?: ReactNode | ((expanded: boolean) => ReactNode);
  /** Full text in a tooltip while it is cut: true shows the content itself. */
  tooltip?: boolean | ReactNode;
  /** Opened or closed by the button. */
  onExpand?: (event: MouseEvent<HTMLElement>, info: { expanded: boolean }) => void;
  /** Called when the text gets cut or stops being cut (after a resize). */
  onEllipsis?: (ellipsis: boolean) => void;
}

/** Ellipsis settings of Text: one line only. */
export interface TextEllipsis {
  /** Full text in a tooltip while it is cut: true shows the content itself. */
  tooltip?: boolean | ReactNode;
}

interface TypographyCommon extends PartProps<TypographyPart> {
  /** Color by meaning. */
  type?: TypographyType;
  /** Greyed out and not selectable. @default false */
  disabled?: boolean;
  /** Highlighted with a marker. @default false */
  mark?: boolean;
  /** Inline code. @default false */
  code?: boolean;
  /** A keyboard key. @default false */
  keyboard?: boolean;
  /** Underlined. @default false */
  underline?: boolean;
  /** Struck through. @default false */
  delete?: boolean;
  /** Bold. @default false */
  strong?: boolean;
  /** Italic. @default false */
  italic?: boolean;
  /**
   * Says the meaning of a success / warning / danger type to screen readers (color alone is not enough):
   * true reads locale.successLabel / warningLabel / dangerLabel before the text, a node reads that instead.
   * @default false
   */
  typeLabel?: boolean | ReactNode;
  /** A copy button after the text. */
  copyable?: boolean | TypographyCopyable;
  /** Texts. */
  locale?: Partial<typeof DEFAULT_LOCALE>;
  children?: ReactNode;
}

export interface TextProps extends TypographyCommon, Omit<HTMLAttributes<HTMLSpanElement>, 'className' | 'style' | 'children' | 'type'> {
  /** Cut to one line with "…". */
  ellipsis?: boolean | TextEllipsis;
}

export interface ParagraphProps extends TypographyCommon, Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'type'> {
  /** Cut after some lines with "…"; can open. */
  ellipsis?: boolean | TypographyEllipsis;
}

export interface TitleProps extends TypographyCommon, Omit<HTMLAttributes<HTMLHeadingElement>, 'className' | 'style' | 'children' | 'type'> {
  /** Heading level: h1 to h5. @default 1 */
  level?: TitleLevel;
  /** Cut after some lines with "…"; can open. */
  ellipsis?: boolean | TypographyEllipsis;
}

export interface LinkProps
  extends Omit<TypographyCommon, 'type' | 'typeLabel' | 'mark' | 'keyboard' | 'code'>,
    Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'style' | 'children' | 'type'> {
  /** Cut to one line with "…". */
  ellipsis?: boolean | TextEllipsis;
}

export interface TypographyProps extends Omit<HTMLAttributes<HTMLElement>, 'className' | 'style' | 'children'>, PartProps<'root'> {
  children?: ReactNode;
}

interface BaseOptions {
  tag: string;
  root: string;
  inline: boolean;
  rest: Record<string, unknown>;
  ellipsis?: boolean | TypographyEllipsis | TextEllipsis;
  /** Expanding allowed (Paragraph, Title). */
  multiline: boolean;
  /** Color by meaning (read out with typeLabel). */
  type?: TypographyType;
}

/** The shared body of Title / Text / Paragraph / Link. */
function useBase(props: TypographyCommon, { tag, root, inline, rest, ellipsis: ellipsisProp, multiline, type }: BaseOptions): ReactNode {
  const { mark, code, keyboard, underline, delete: del, strong, italic, copyable, typeLabel, locale: localeProp, className, style, classNames, styles, children } = props;
  const locale = useComponentLocale('Typography', DEFAULT_LOCALE, localeProp);
  const icons = useIcons(ICONS);
  const slot = slots('typography', { className, style, classNames, styles });
  const ellipsis = normalizeEllipsis<TypographyEllipsis>(ellipsisProp as boolean | TypographyEllipsis | undefined);
  const copy = normalizeCopyable<TypographyCopyable>(copyable);
  const contentRef = useRef<HTMLSpanElement>(null);

  const [innerExpanded, setInnerExpanded] = useState(false);
  const expanded = multiline ? (ellipsis?.expanded ?? innerExpanded) : false;
  const rows = multiline ? ellipsisRows(ellipsis?.rows) : 1;
  const cut = !!ellipsis && !expanded;

  // whether the text is really cut (so "more" and the tooltip only show then)
  const [overflow, setOverflow] = useState(false);
  const onEllipsis = ellipsis?.onEllipsis;
  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!cut || !el) {
      setOverflow(false);
      return;
    }
    const measure = () => {
      const next = el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
      setOverflow((prev) => {
        if (prev !== next) onEllipsis?.(next);
        return next;
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cut, rows, children]); // eslint-disable-line react-hooks/exhaustive-deps

  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mounted = useRef(true);
  // "Copied" stays while the pointer is on the button or it has focus; it goes once both left after the time
  const held = useRef({ hover: false, focus: false, expired: false });
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);
  const releaseFeedback = () => {
    const h = held.current;
    if (h.expired && !h.hover && !h.focus) {
      h.expired = false;
      setCopyState('idle');
    }
  };
  const doCopy = async (e: MouseEvent<HTMLButtonElement>) => {
    e.persist?.();
    const source = copy?.text;
    let ok = false;
    try {
      const text = typeof source === 'function' ? await source() : (source ?? visibleText(contentRef.current));
      ok = await copyText(String(text ?? ''));
    } catch {
      ok = false;
    }
    if (!mounted.current) return;
    setCopyState(ok ? 'copied' : 'failed');
    clearTimeout(timer.current);
    held.current.expired = false;
    timer.current = setTimeout(() => {
      held.current.expired = true;
      releaseFeedback();
    }, TYPOGRAPHY_COPY_FEEDBACK_MS);
    if (ok) copy?.onCopy?.(e);
  };
  const holdOn = (key: 'hover' | 'focus') => () => {
    held.current[key] = true;
  };
  const holdOff = (key: 'hover' | 'focus') => () => {
    held.current[key] = false;
    releaseFeedback();
  };

  // with a one-way "more" the button goes away once opened: focus moves to the opened text instead of the page
  const focusAfterOpen = useRef(false);
  const toggle = (e: MouseEvent<HTMLElement>) => {
    const next = !expanded;
    focusAfterOpen.current = next && ellipsis?.expandable !== 'collapsible';
    if (ellipsis?.expanded === undefined) setInnerExpanded(next);
    ellipsis?.onExpand?.(e, { expanded: next });
  };
  useEffect(() => {
    if (!focusAfterOpen.current) return;
    focusAfterOpen.current = false;
    if (expanded) contentRef.current?.focus({ preventScroll: true });
  }, [expanded]);

  // decorations as their own elements, outermost first; del and mark say what they mean to screen readers
  const srHint = (text: ReactNode) => (
    <span className={TYPOGRAPHY_SR_HINT} {...{ [SR_HINT_ATTR]: '' }}>
      {text}{' '}
    </span>
  );
  let body: ReactNode = children;
  for (const t of decorationTags({ mark, code, keyboard, underline, delete: del, strong, italic }).reverse()) {
    const hint = t === 'del' ? locale.deleted : t === 'mark' ? locale.marked : null;
    body = createElement(t, { className: TYPOGRAPHY_DECORATION[t] }, hint ? srHint(hint) : null, body);
  }

  const expandable = multiline && ellipsis?.expandable;
  const tip = ellipsis && 'tooltip' in ellipsis ? ellipsis.tooltip : undefined;
  const tipShown = cut && !!tip && overflow;
  const focusTarget = expanded && expandable === true;
  const look = cut ? ellipsisLook(rows, inline) : null;
  let content: ReactNode = (
    <span
      ref={contentRef}
      // cut text with a tooltip takes Tab focus so the tooltip also opens from the keyboard
      tabIndex={tipShown ? 0 : focusTarget ? -1 : undefined}
      {...slot('content', cx(look?.className, tipShown && TYPOGRAPHY_CONTENT_FOCUSABLE, focusTarget && 'outline-none'), look?.style as CSSProperties | undefined)}
    >
      {body}
    </span>
  );
  if (tipShown) content = <Tooltip title={tip === true ? children : tip}>{content}</Tooltip>;

  const showExpand = expandable && (expanded ? expandable === 'collapsible' : overflow);
  const symbol = ellipsis?.symbol;
  const expandText = typeof symbol === 'function' ? symbol(expanded) : (symbol ?? (expanded ? locale.collapse : locale.expand));

  const copyTips = copy?.tooltips === false ? null : (copy?.tooltips ?? [locale.copy, locale.copied]);
  // the label names what is copied, so several copy buttons on a page can be told apart
  const copySource = copy?.text;
  const copyLabel = copy ? copyButtonLabel(locale.copy, typeof copySource === 'string' ? copySource : nodeText(children)) : '';
  const copyIcon =
    copyState === 'copied'
      ? (copy?.icon?.[1] ?? <icons.Check aria-hidden="true" />)
      : copyState === 'failed'
        ? <icons.CircleAlert aria-hidden="true" />
        : (copy?.icon?.[0] ?? <icons.Copy aria-hidden="true" />);
  let copyButton: ReactNode = copy ? (
    <button
      type="button"
      aria-label={copyLabel}
      onClick={doCopy}
      onMouseEnter={holdOn('hover')}
      onMouseLeave={holdOff('hover')}
      onFocus={holdOn('focus')}
      onBlur={holdOff('focus')}
      {...slot('copy', cx(TYPOGRAPHY_COPY, cut && !inline ? TYPOGRAPHY_COPY_BESIDE_CUT : TYPOGRAPHY_COPY_INLINE, copyState === 'failed' && TYPOGRAPHY_COPY_FAILED))}
    >
      {copyIcon}
    </button>
  ) : null;
  if (copyButton && copyTips) {
    const copyTip = copyState === 'copied' ? copyTips[1] : copyState === 'failed' ? locale.copyFailed : copyTips[0];
    copyButton = <Tooltip title={copyTip}>{copyButton}</Tooltip>;
  }

  // the meaning of a type color, for screen readers
  const typeHint =
    typeLabel && type && TYPOGRAPHY_LABELED_TYPES.includes(type) ? srHint(typeLabel === true ? locale[`${type as 'success' | 'warning' | 'danger'}Label`] : typeLabel) : null;

  // grey alone says nothing to a screen reader, and aria-disabled is ignored on plain text (a link says it itself)
  const disabledHint = props.disabled && tag !== 'a' ? srHint(locale.disabledLabel) : null;

  // a cut block keeps its buttons on the last line, next to the "…"
  const actionsBesideCut = cut && !inline && (showExpand || copy);
  return createElement(
    tag,
    { ...rest, ...slot('root', cx(root, actionsBesideCut && 'flex items-end')) },
    <>
      {disabledHint}
      {typeHint}
      {content}
      {showExpand && (
        <button type="button" aria-expanded={expanded} onClick={toggle} {...slot('expand', cx(TYPOGRAPHY_EXPAND, actionsBesideCut && 'shrink-0'))}>
          {expandText}
        </button>
      )}
      {copyButton}
      <span className="sr-only" aria-live="polite">
        {copyState === 'copied' ? locale.copied : copyState === 'failed' ? locale.copyFailed : ''}
      </span>
    </>
  );
}

/** Keys of the shared props: they never reach the DOM element. */
const COMMON_KEYS = ['type', 'typeLabel', 'disabled', 'mark', 'code', 'keyboard', 'underline', 'delete', 'strong', 'italic', 'copyable', 'ellipsis', 'locale', 'className', 'style', 'classNames', 'styles', 'children', 'level'];

/** The props left for the DOM element. */
function domRest(p: object): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p)) if (!COMMON_KEYS.includes(k)) out[k] = v;
  return out;
}

function Text(props: TextProps) {
  const p = useComponentProps('Typography.Text', props);
  return useBase(p, { tag: 'span', root: textClass(p.type, p.disabled), inline: true, rest: { ...domRest(p), 'aria-disabled': p.disabled || undefined }, ellipsis: p.ellipsis, multiline: false, type: p.type });
}

function Paragraph(props: ParagraphProps) {
  const p = useComponentProps('Typography.Paragraph', props);
  return useBase(p, { tag: 'div', root: paragraphClass(p.type, p.disabled), inline: false, rest: { ...domRest(p), 'aria-disabled': p.disabled || undefined }, ellipsis: p.ellipsis, multiline: true, type: p.type });
}

function Title(props: TitleProps) {
  const p = useComponentProps('Typography.Title', props);
  const n = titleLevel(p.level ?? 1);
  return useBase(p, { tag: `h${n}`, root: titleClass(n, p.type, p.disabled), inline: false, rest: { ...domRest(p), 'aria-disabled': p.disabled || undefined }, ellipsis: p.ellipsis, multiline: true, type: p.type });
}

function Link(props: LinkProps) {
  const p = useComponentProps('Typography.Link', props);
  const locale = useComponentLocale('Typography', DEFAULT_LOCALE, p.locale);
  const { href, onClick, ...rest } = domRest(p) as Record<string, unknown> & Pick<LinkProps, 'href' | 'onClick' | 'onKeyDown' | 'target' | 'rel' | 'role' | 'title' | 'tabIndex'>;
  // a disabled link has no href (not followed, not in the tab order) and says so to screen readers
  let linkRest: Record<string, unknown> = p.disabled
    ? { ...rest, role: 'link', 'aria-disabled': true, onClick: (e: MouseEvent<HTMLAnchorElement>) => e.preventDefault() }
    : { ...rest, href, onClick, title: rest.title ?? (href && rest.target === '_blank' ? locale.newTab : undefined), rel: rest.target === '_blank' ? (rest.rel ?? 'noopener noreferrer') : rest.rel };
  // an action without an address is a button: it gets Tab focus and works with Enter and Space
  if (!p.disabled && !href && onClick) {
    const { onKeyDown } = rest;
    linkRest = {
      ...linkRest,
      role: rest.role ?? 'button',
      tabIndex: rest.tabIndex ?? 0,
      onKeyDown: (e: KeyboardEvent<HTMLAnchorElement>) => {
        onKeyDown?.(e);
        if (e.defaultPrevented || e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          e.currentTarget.click();
        }
      },
    };
  }
  return useBase(p, { tag: 'a', root: linkClass(p.disabled), inline: true, rest: linkRest, ellipsis: p.ellipsis, multiline: false });
}

/**
 * Text styles of a page: Typography.Title for headings (h1 to h5), Typography.Text for inline text,
 * Typography.Paragraph for blocks of text, Typography.Link for links. Each one can take a color by meaning
 * (type), decorations (strong, italic, underline, delete, mark, code, keyboard), a copy button
 * (copyable) and an ellipsis (Paragraph and Title: after some lines, with a "more" button).
 * The Typography wrapper itself is an <article> with the body text color.
 * Defaults can come from <ConfigProvider components={{ 'Typography.Text': {...}, ... }}>.
 */
function Typography(props: TypographyProps) {
  const { className, style, classNames, styles, children, ...rest } = useComponentProps('Typography', props);
  const slot = slots('typography', { className, style, classNames, styles });
  return (
    <article {...rest} {...slot('root', TYPOGRAPHY_ROOT)}>
      {children}
    </article>
  );
}

Typography.Text = Text;
Typography.Paragraph = Paragraph;
Typography.Title = Title;
Typography.Link = Link;

export default Typography;
