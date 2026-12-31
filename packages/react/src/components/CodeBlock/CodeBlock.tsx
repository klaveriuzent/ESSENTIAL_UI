import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { codeLines, highlightCode, lineSet } from '@klaveriuzent/essential-ui-core/CodeBlock/highlight.js';
import {
  CODE_BLOCK_INK_INSET,
  CODE_BLOCK_MARK,
  CODE_BLOCK_TABS,
  codeBlockBodyClass,
  codeBlockCodeClass,
  codeBlockCopyClass,
  codeBlockHeaderClass,
  codeBlockIndicatorClass,
  codeBlockLineClass,
  codeBlockLineNumberClass,
  codeBlockNumberWidth,
  codeBlockRootClass,
  codeBlockScrollable,
  codeBlockStatusClass,
  codeBlockTabClass,
  codeBlockTitleClass,
  codeTokenClass,
  copyText,
} from '@klaveriuzent/essential-ui-core/recipes/code-block.js';
import type { CodeBlockPart, CodeBlockVariant } from '@klaveriuzent/essential-ui-core/recipes/code-block.js';
import { Check, CircleAlert, Copy } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';

export type { CodeBlockPart, CodeBlockVariant };

/** One tab of a CodeBlock with several languages. */
export interface CodeBlockItem {
  /** Unique key. */
  key: string;
  /** Tab text, e.g. "React" or "Blazor". */
  label: ReactNode;
  /** The code. */
  code: string;
  /** Language for the colors (js, ts, jsx, tsx, html, vue, razor, css, json, csharp, bash). @default the CodeBlock's language */
  language?: string;
}

export interface CodeBlockProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'title' | 'onChange'>, PartProps<CodeBlockPart> {
  /** The code (one language). Ignored when `items` is given. */
  code?: string;
  /** Language for the colors: js, ts, jsx, tsx, html, xml, vue, razor, css, json, csharp, bash; other names show plain text. */
  language?: string;
  /** Text in the header, e.g. a file name. */
  title?: ReactNode;
  /** Several versions of the code, one tab each (React / Vue / Blazor, npm / yarn, ...). */
  items?: CodeBlockItem[];
  /** The open tab (controlled). */
  activeKey?: string;
  /** The tab open at first. @default the first item */
  defaultActiveKey?: string;
  /** A tab was picked. */
  onChange?: (key: string) => void;
  /** Copy button. @default true */
  copyable?: boolean;
  /** The code was copied: the text and the open tab's key. */
  onCopied?: (text: string, key?: string) => void;
  /** Line numbers; a number is the first line's number. @default false */
  lineNumbers?: boolean | number;
  /** Lines to highlight (1-based): [2, 5] or "2, 4-6". */
  highlightLines?: number[] | string;
  /** Long lines wrap instead of scrolling sideways: true always, false never; not set, they wrap on narrow screens (under 640 px) only. */
  wrap?: boolean;
  /** Height limit; taller code scrolls (number = px). */
  maxHeight?: number | string;
  /** dark: a dark panel in both page themes; light: the page surface, dark in dark mode. @default 'dark' */
  variant?: CodeBlockVariant;
  /** Texts. */
  locale?: Partial<typeof DEFAULT_LOCALE>;
}

const DEFAULT_LOCALE = {
  copy: 'Copy code',
  copied: 'Copied',
  copyFailed: 'Could not copy',
  copyFailedHelp: 'Could not copy. Select the code and press Ctrl+C.',
  region: 'Code',
  tabs: 'Code versions',
};

const ICONS = { Check, CircleAlert, Copy };

/**
 * Code with colors, for docs pages, settings screens (an API key, a webhook payload) or examples
 * in an app. Several languages go in tabs; a copy button copies the open one. The code is always
 * shown as text (it never runs, whatever it holds). Colors come from a small built-in highlighter
 * for js/ts/jsx/tsx, html/xml/vue/razor, css, json, csharp and bash.
 * Defaults for every CodeBlock can come from <ConfigProvider components={{ CodeBlock: {...} }}>.
 */
export default function CodeBlock(props: CodeBlockProps) {
  const {
    code,
    language,
    title,
    items,
    activeKey: activeKeyProp,
    defaultActiveKey,
    onChange,
    copyable = true,
    onCopied,
    lineNumbers = false,
    highlightLines,
    wrap,
    maxHeight,
    variant = 'dark',
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('CodeBlock', props);
  const slot = slots('code-block', { className, style, classNames, styles });
  const locale = useComponentLocale('CodeBlock', DEFAULT_LOCALE, localeProp);
  const icons = useIcons(ICONS);
  const tabsId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const list = items?.length ? items : null;
  const [innerKey, setInnerKey] = useState<string | undefined>(defaultActiveKey);
  const wanted = activeKeyProp ?? innerKey;
  const active = list ? (list.find((it) => String(it.key) === String(wanted)) ?? list[0]) : null;
  const text = (active ? active.code : code) ?? '';
  const lang = active?.language ?? language;

  // the line under the open tab slides between the measured tabs
  const tabsRef = useRef<HTMLDivElement>(null);
  const [ink, setInk] = useState<{ left: number; width: number } | null>(null);
  const activeIndex = list && active ? list.indexOf(active) : -1;
  const measureInk = () => {
    const tab = activeIndex >= 0 ? tabRefs.current[activeIndex] : null;
    const box = tab && tab.offsetWidth ? { left: tab.offsetLeft + CODE_BLOCK_INK_INSET, width: Math.max(0, tab.offsetWidth - 2 * CODE_BLOCK_INK_INSET) } : null;
    setInk((prev) => (prev?.left === box?.left && prev?.width === box?.width ? prev : box));
  };
  useLayoutEffect(measureInk);
  // tabs change size without a render too (web font loaded, a hidden parent shown)
  useLayoutEffect(() => {
    const el = tabsRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => measureInk());
    ro.observe(el);
    for (const tab of tabRefs.current) if (tab) ro.observe(tab);
    return () => ro.disconnect();
  }, [list?.length, activeIndex]); // eslint-disable-line react-hooks/exhaustive-deps -- measureInk reads the same values

  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  // the code area takes a tab stop (to scroll by keyboard) only when its code does not fit
  const bodyRef = useRef<HTMLPreElement>(null);
  const [scrollable, setScrollable] = useState(true);
  useLayoutEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const check = () => setScrollable(codeBlockScrollable(el));
    check();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [text, wrap, maxHeight, lineNumbers]);

  const resetCopy = () => {
    clearTimeout(timer.current);
    setCopyState('idle');
  };

  const pick = (key: string) => {
    if (key !== String(active?.key)) resetCopy();
    if (activeKeyProp === undefined) setInnerKey(key);
    if (key !== String(active?.key)) onChange?.(key);
  };

  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!list) return;
    const to = e.key === 'ArrowRight' ? index + 1 : e.key === 'ArrowLeft' ? index - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : null;
    if (to === null) return;
    e.preventDefault();
    const next = (to + list.length) % list.length;
    pick(String(list[next].key));
    tabRefs.current[next]?.focus();
  };

  // "copied" goes away after a moment; a failure stays (with what to do instead) until the next copy or tab
  const copy = async () => {
    resetCopy();
    const ok = await copyText(text);
    if (!alive.current) return;
    setCopyState(ok ? 'copied' : 'failed');
    clearTimeout(timer.current);
    if (ok) timer.current = setTimeout(() => setCopyState('idle'), 1600);
    if (ok) onCopied?.(text, active ? String(active.key) : undefined);
  };

  const lines = codeLines(highlightCode(text, lang));
  const marked = lineSet(highlightLines);
  const first = typeof lineNumbers === 'number' && Number.isFinite(lineNumbers) ? Math.trunc(lineNumbers) : 1;
  const showNumbers = lineNumbers !== false && lineNumbers != null;
  const header = !!(list || title);
  const panelId = list ? `${tabsId}-panel` : undefined;
  const titleId = `${tabsId}-title`;
  const plainTitle = typeof title === 'string' || typeof title === 'number' ? String(title) : null;
  // without tabs, a code area that scrolls is a named region
  const region = !list && scrollable;

  const copyLabel = copyState === 'copied' ? locale.copied : copyState === 'failed' ? locale.copyFailed : locale.copy;
  const copyButton = copyable ? (
    <button type="button" onClick={copy} aria-label={copyLabel} title={copyLabel} {...slot('copy', codeBlockCopyClass({ floating: !header, variant }))}>
      {copyState === 'copied' ? <icons.Check aria-hidden="true" /> : copyState === 'failed' ? <icons.CircleAlert aria-hidden="true" /> : <icons.Copy aria-hidden="true" />}
    </button>
  ) : null;

  return (
    <div {...rest} {...slot('root', codeBlockRootClass(variant))}>
      {header && (
        <div {...slot('header', codeBlockHeaderClass(variant))}>
          {title != null && <span id={titleId} {...slot('title', codeBlockTitleClass(variant))}>{title}</span>}
          {list && (
            <div ref={tabsRef} role="tablist" aria-label={locale.tabs} {...slot('tabs', CODE_BLOCK_TABS)}>
              {list.map((it, i) => {
                const on = it === active;
                return (
                  <button
                    key={it.key}
                    ref={(el) => {
                      tabRefs.current[i] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`${tabsId}-tab-${i}`}
                    aria-selected={on}
                    aria-controls={panelId}
                    tabIndex={on ? 0 : -1}
                    onClick={() => pick(String(it.key))}
                    onKeyDown={(e) => onTabKey(e, i)}
                    {...slot('tab', codeBlockTabClass({ active: on, variant, inkReady: !!ink }))}
                  >
                    {it.label}
                  </button>
                );
              })}
              {ink && <span aria-hidden="true" {...slot('indicator', codeBlockIndicatorClass(variant), ink)} />}
            </div>
          )}
          {copyButton}
        </div>
      )}
      {!header && copyButton}
      <pre
        ref={bodyRef}
        id={panelId}
        role={list ? 'tabpanel' : region ? 'region' : undefined}
        aria-labelledby={list ? `${tabsId}-tab-${list.indexOf(active!)}` : region && title != null && plainTitle == null ? titleId : undefined}
        aria-label={region && (title == null || plainTitle != null) ? (plainTitle ? `${locale.region} ${plainTitle}` : locale.region) : undefined}
        tabIndex={list || scrollable ? 0 : undefined}
        {...slot('body', codeBlockBodyClass({ wrap, floating: !header && copyable, variant }), maxHeight != null ? { maxHeight } : undefined)}
      >
        <code className={codeBlockCodeClass(wrap)}>
          {lines.map((tokens, i) => {
            const hot = marked.has(i + 1);
            const Text = hot ? 'mark' : 'span';
            return (
            <span key={i} {...slot('line', codeBlockLineClass({ highlighted: hot, variant }))}>
              {showNumbers && (
                <span aria-hidden="true" {...slot('lineNumber', codeBlockLineNumberClass(variant), { width: codeBlockNumberWidth(first + lines.length - 1) })}>
                  {first + i}
                </span>
              )}
              <Text className={hot ? CODE_BLOCK_MARK : 'min-w-0'}>
                {tokens.map((t, j) =>
                  t.type === 'plain' ? (
                    t.text
                  ) : (
                    <span key={j} className={codeTokenClass(t.type, variant)}>
                      {t.text}
                    </span>
                  )
                )}
              </Text>
            </span>
            );
          })}
        </code>
      </pre>
      <div role="status" {...slot('status', codeBlockStatusClass({ failed: copyState === 'failed', variant }))}>
        {copyState === 'failed' && <icons.CircleAlert aria-hidden="true" />}
        {copyState === 'copied' ? locale.copied : copyState === 'failed' ? locale.copyFailedHelp : ''}
      </div>
    </div>
  );
}
