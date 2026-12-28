/*
 * <eui-code-block>: the CodeBlock component as a custom element.
 *   <eui-code-block language="ts" code="const total = 1250;"></eui-code-block>
 *   <eui-code-block language="html" title="index.html"><template><eui-button>Save</eui-button></template></eui-code-block>
 *   <eui-code-block items='[{"key":"html","label":"HTML","language":"html","code":"..."},{"key":"vue","label":"Vue","language":"vue","code":"..."}]'></eui-code-block>
 * The code comes from `code`, or else from a <template> inside (its markup, so HTML samples need no
 * escaping) or the element's text; leading indentation is removed. It is always shown as text: nothing
 * in it runs. Several versions go in `items`, one tab each.
 * Props: code, language (js, ts, jsx, tsx, html, xml, vue, razor, css, json, csharp, bash), title, items
 * (JSON), active-key, default-active-key, copyable (default true), line-numbers (true or the first
 * number), highlight-lines ("2, 4-6" or JSON list), wrap (true / false; not set: wraps on narrow screens only), max-height (JSON: number = px, or a CSS length),
 * variant (dark | light), locale.
 * Parts: root, header, title, tabs, tab, indicator (the line that slides to the open tab), copy, body, line,
 * lineNumber, status (data-slot="code-block", ...).
 * Events: change ({ activeKey }), copied ({ text, key }).
 */
import { Check, CircleAlert, Copy } from '@klaveriuzent/essential-ui-core/icons.js';
import { codeLines, dedentCode, highlightCode, lineSet } from '@klaveriuzent/essential-ui-core/CodeBlock/highlight.js';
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
import type { CodeBlockVariant } from '@klaveriuzent/essential-ui-core/recipes/code-block.js';
import { EuiElement } from './base.ts';
import type { ElementProps, EventDefs, PropDefs } from './base.ts';
import { h, setAttrs, svgIcon } from './dom.ts';
import codeBlockTexts from '@klaveriuzent/essential-ui-core/locale/en_US/CodeBlock.js';

/** One tab of <eui-code-block items>. */
export interface CodeBlockItem {
  key: string;
  label: string;
  code: string;
  language?: string;
}
/** detail of the change event */
export interface CodeBlockChangeDetail {
  activeKey: string;
}
/** detail of the copied event */
export interface CodeBlockCopiedDetail {
  text: string;
  key?: string;
}

let uid = 0;

/** The first line number, or null for no numbers: from an attribute ('' / 'true' / '10') or a property (true / 10). */
function lineStart(v: unknown): number | null {
  if (v === true) return 1;
  if (typeof v === 'number') return Number.isFinite(v) ? Math.trunc(v) : null;
  if (typeof v !== 'string') return null;
  const t = v.trim();
  if (t === '' || t === 'true') return 1;
  const n = Number(t);
  return t !== 'false' && Number.isFinite(n) ? Math.trunc(n) : null;
}

/** Position of an item by key (each read of `items` may give new objects). */
const keyIndex = (items: CodeBlockItem[], item: CodeBlockItem | null): number => (item ? items.findIndex((i) => String(i.key) === String(item.key)) : -1);

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

/**
 * The markup written in a <template>, as typed: unlike innerHTML, text keeps its < > & (script samples
 * read right). Only read as text for display. The HTML parser lower-cases tag names, so samples with
 * capitals (Razor, Vue components) go in `code` or `items`.
 */
function markupOf(nodes: NodeListOf<ChildNode> | ChildNode[]): string {
  let out = '';
  for (const n of nodes) {
    if (n.nodeType === 3) out += n.textContent ?? '';
    else if (n.nodeType === 8) out += `<!--${n.textContent ?? ''}-->`;
    else if (n.nodeType === 1) {
      const el = n as Element;
      const name = el.localName;
      let attrs = '';
      for (const a of el.attributes) attrs += a.value === '' ? ` ${a.name}` : ` ${a.name}="${a.value.replace(/"/g, '&quot;')}"`;
      const kids = name === 'template' ? (el as HTMLTemplateElement).content.childNodes : el.childNodes;
      out += `<${name}${attrs}>`;
      if (!VOID.has(name)) out += `${markupOf(kids)}</${name}>`;
    }
  }
  return out;
}

export class EuiCodeBlock extends EuiElement {
  static override part = 'code-block';
  static override preset = 'CodeBlock';
  static override defaultTexts = { CodeBlock: codeBlockTexts };
  static override events = {
    change: "import('./code-block.js').CodeBlockChangeDetail",
    copied: "import('./code-block.js').CodeBlockCopiedDetail",
  } satisfies EventDefs;
  static override props = {
    code: { type: 'string' },
    language: { type: 'string' },
    title: { type: 'string', consume: true },
    items: { type: 'json', tsType: "import('./code-block.js').CodeBlockItem[]" },
    activeKey: { type: 'string', attribute: 'active-key' },
    defaultActiveKey: { type: 'string', attribute: 'default-active-key' },
    copyable: { type: 'boolean', default: true },
    // a bare line-numbers attribute (or "true") turns them on, line-numbers="10" starts at 10; read by lineStart()
    lineNumbers: { type: 'string', attribute: 'line-numbers', tsType: 'boolean | number' },
    highlightLines: { type: 'json', attribute: 'highlight-lines', tsType: 'number[] | string' },
    // not set: long lines wrap on narrow screens only
    wrap: { type: 'boolean' },
    maxHeight: { type: 'json', attribute: 'max-height', tsType: 'number | string' },
    variant: { type: 'string', default: 'dark', tsType: "'dark' | 'light'" },
    locale: { type: 'json', tsType: 'Record<string, unknown>' },
  } satisfies PropDefs;

  // Props (accessors made by define(); see button.ts)
  declare code: string | undefined;
  declare language: string | undefined;
  declare items: CodeBlockItem[] | undefined;
  declare activeKey: string | undefined;
  declare defaultActiveKey: string | undefined;
  declare copyable: boolean;
  declare lineNumbers: boolean | number | undefined; // an attribute value stays a string until lineStart()
  declare highlightLines: number[] | string | undefined;
  declare wrap: boolean | undefined;
  declare maxHeight: number | string | undefined;
  declare variant: 'dark' | 'light';
  declare locale: Record<string, unknown> | undefined;

  // Internal state, made on the first render
  declare _root: HTMLDivElement | undefined;
  declare _header: HTMLDivElement;
  declare _title: HTMLSpanElement;
  declare _tablist: HTMLDivElement;
  declare _tabs: Map<string, HTMLButtonElement>;
  /** the line that slides to the open tab, and where it sits (null: not measured, the tab draws its own) */
  declare _ink: HTMLSpanElement;
  declare _inkBox: { left: number; width: number } | null | undefined;
  declare _resize: ResizeObserver | undefined;
  declare _bodyResize: ResizeObserver | undefined;
  declare _scrollable: boolean;
  declare _copy: HTMLButtonElement;
  declare _body: HTMLPreElement;
  declare _code: HTMLElement;
  declare _status: HTMLSpanElement;
  declare _id: string;
  declare _current: string | undefined;
  declare _copyState: 'idle' | 'copied' | 'failed';
  declare _timer: ReturnType<typeof setTimeout> | undefined;
  declare _shown: string | undefined;

  override disconnected(): void {
    clearTimeout(this._timer);
  }

  /** The open tab's line box, or null while the tab is not laid out. */
  _measureInk(): { left: number; width: number } | null {
    const active = this._active;
    const tab = active ? this._tabs?.get(String(active.key)) : undefined;
    return tab && tab.isConnected && tab.offsetWidth ? { left: tab.offsetLeft + CODE_BLOCK_INK_INSET, width: Math.max(0, tab.offsetWidth - 2 * CODE_BLOCK_INK_INSET) } : null;
  }

  get _items(): CodeBlockItem[] {
    const items = this.prop('items');
    return Array.isArray(items) ? items.filter((i): i is CodeBlockItem => !!i && i.key != null) : [];
  }

  get _active(): CodeBlockItem | null {
    const items = this._items;
    if (!items.length) return null;
    const own = this.prop('activeKey');
    const want = own !== undefined && own !== null ? own : (this._current ?? this.prop('defaultActiveKey'));
    return items.find((i) => String(i.key) === String(want)) ?? items[0];
  }

  /** The code shown: the open tab's, `code`, or the <template> / text written inside the element. */
  get _text(): string {
    const active = this._active;
    if (active) return String(active.code ?? '');
    const code = this.prop('code');
    if (typeof code === 'string') return code;
    const nodes = this.slotted('default');
    const tpl = nodes.find((n): n is HTMLTemplateElement => n.nodeName === 'TEMPLATE');
    const raw = tpl ? markupOf(tpl.content.childNodes) : nodes.map((n) => n.textContent ?? '').join('');
    return dedentCode(raw);
  }

  _pick(key: string): void {
    if (key !== String(this._active?.key)) {
      this.emit('change', { activeKey: key } satisfies CodeBlockChangeDetail);
      clearTimeout(this._timer);
      this._copyState = 'idle';
    }
    this._current = key;
    this.requestUpdate();
  }

  _onTabKey(e: KeyboardEvent): void {
    const items = this._items;
    const index = keyIndex(items, this._active);
    const to = e.key === 'ArrowRight' ? index + 1 : e.key === 'ArrowLeft' ? index - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : null;
    if (to === null || !items.length) return;
    e.preventDefault();
    const next = items[(to + items.length) % items.length];
    this._pick(String(next.key));
    // the tab buttons are kept, so the one picked can take focus right away
    queueMicrotask(() => this._tabs.get(String(next.key))?.focus());
  }

  // "copied" goes away after a moment; a failure stays (with what to do instead) until the next copy or tab
  async _doCopy(): Promise<void> {
    const text = this._text;
    clearTimeout(this._timer);
    if (this._copyState !== 'idle') {
      this._copyState = 'idle';
      this.requestUpdate();
    }
    const ok = await copyText(text);
    this._copyState = ok ? 'copied' : 'failed';
    clearTimeout(this._timer);
    if (ok)
      this._timer = setTimeout(() => {
        this._copyState = 'idle';
        this.requestUpdate();
      }, 1600);
    if (ok) this.emit('copied', { text, key: this._active ? String(this._active.key) : undefined } satisfies CodeBlockCopiedDetail);
    this.requestUpdate();
  }

  override render(p: ElementProps<typeof EuiCodeBlock>): void {
    if (!this._root) {
      this._id = `eui-code-${++uid}`;
      this._tabs = new Map();
      this._copyState = 'idle';
      this._root = h('div');
      this._header = this.mark(h('div'));
      this._title = this.mark(h('span'));
      this._tablist = this.mark(h('div', { attrs: { role: 'tablist' }, on: { keydown: (e) => this._onTabKey(e as KeyboardEvent) } }));
      this._ink = this.mark(h('span', { attrs: { 'aria-hidden': 'true' } }));
      // tabs change size without a render too (web font loaded, a hidden parent shown)
      if (typeof ResizeObserver !== 'undefined') {
        this._resize = new ResizeObserver(() => {
          const box = this._measureInk();
          if (box?.left !== this._inkBox?.left || box?.width !== this._inkBox?.width) this.requestUpdate();
        });
        this._resize.observe(this._tablist);
      }
      this._copy = this.mark(h('button', { attrs: { type: 'button' }, on: { click: () => void this._doCopy() } }));
      this._body = this.mark(h('pre', { attrs: { tabindex: '0' } }));
      this._code = this.mark(h('code'));
      this._body.append(this._code);
      this._scrollable = true;
      // the code area takes a tab stop (to scroll by keyboard) only when its code does not fit
      if (typeof ResizeObserver !== 'undefined') {
        this._bodyResize = new ResizeObserver(() => {
          if (codeBlockScrollable(this._body) !== this._scrollable) this.requestUpdate();
        });
        this._bodyResize.observe(this._body);
        this._bodyResize.observe(this._code);
      }
      this._status = this.mark(h('div', { attrs: { role: 'status' } }));
      this._root.append(this._body, this._status);
    }
    const root = this._root;
    this.own(root);
    const part = this.parts(p);
    const texts = this.texts('CodeBlock', p.locale) as { copy: string; copied: string; copyFailed: string; copyFailedHelp: string; region: string; tabs: string };
    const variant: CodeBlockVariant = p.variant === 'light' ? 'light' : 'dark';
    const items = this._items;
    const active = this._active;
    const text = this._text;
    const title = p.title;
    const header = items.length > 0 || (title != null && title !== '');
    const copyable = p.copyable !== false;

    this.applyPart(root, part('root', codeBlockRootClass(variant)));

    // header: title, tabs, copy button
    if (header) {
      this.applyPart(this._header, part('header', codeBlockHeaderClass(variant)));
      if (title != null && title !== '') {
        this.applyPart(this._title, part('title', codeBlockTitleClass(variant)));
        this._title.textContent = String(title);
        this._title.id = `${this._id}-title`;
        if (this._title.parentNode !== this._header) this._header.prepend(this._title);
      } else this._title.remove();
      if (items.length) {
        this.applyPart(this._tablist, part('tabs', CODE_BLOCK_TABS));
        setAttrs(this._tablist, { 'aria-label': texts.tabs });
        const keys = new Set(items.map((i) => String(i.key)));
        for (const [key, btn] of this._tabs) if (!keys.has(key)) (btn.remove(), this._tabs.delete(key));
        items.forEach((item, i) => {
          const key = String(item.key);
          let btn = this._tabs.get(key);
          if (!btn) {
            btn = h('button', { attrs: { type: 'button', role: 'tab' }, on: { click: () => this._pick(key) } });
            this._tabs.set(key, btn);
            this._resize?.observe(btn);
          }
          const on = !!active && String(item.key) === String(active.key);
          this.applyPart(btn, part('tab', codeBlockTabClass({ active: on, variant, inkReady: !!this._inkBox })));
          setAttrs(btn, { id: `${this._id}-tab-${i}`, 'aria-selected': String(on), 'aria-controls': `${this._id}-panel`, tabindex: on ? '0' : '-1' });
          btn.textContent = String(item.label ?? key);
          if (this._tablist.children[i] !== btn) this._tablist.insertBefore(btn, this._tablist.children[i] ?? null);
        });
        if (this._tablist.parentNode !== this._header) this._header.insertBefore(this._tablist, this._title.parentNode === this._header ? this._title.nextSibling : this._header.firstChild);
      } else this._tablist.remove();
      if (root.firstChild !== this._header) root.prepend(this._header);
      // the line under the open tab: one element that slides to the picked tab
      const box = items.length ? this._measureInk() : null;
      if (box) {
        this.applyPart(this._ink, part('indicator', codeBlockIndicatorClass(variant), box));
        if (this._tablist.lastChild !== this._ink) this._tablist.append(this._ink);
      } else this._ink.remove();
      if (!!box !== !!this._inkBox) {
        // the tabs draw their own line while there is no indicator, and leave it out once there is
        for (const item of items) {
          const on = !!active && String(item.key) === String(active.key);
          this.applyPart(this._tabs.get(String(item.key)) as HTMLButtonElement, part('tab', codeBlockTabClass({ active: on, variant, inkReady: !!box })));
        }
      }
      this._inkBox = box;
    } else (this._header.remove(), (this._inkBox = null));

    // copy button: in the header, or floating in the corner
    if (copyable) {
      const label = this._copyState === 'copied' ? texts.copied : this._copyState === 'failed' ? texts.copyFailed : texts.copy;
      this.applyPart(this._copy, part('copy', codeBlockCopyClass({ floating: !header, variant })));
      setAttrs(this._copy, { 'aria-label': label, title: label });
      const shape = this._copyState === 'copied' ? 'check' : this._copyState === 'failed' ? 'alert' : 'copy';
      if (this._copy.dataset.icon !== shape) {
        this._copy.replaceChildren(svgIcon(shape === 'check' ? Check : shape === 'alert' ? CircleAlert : Copy));
        this._copy.dataset.icon = shape;
      }
      const parent = header ? this._header : root;
      if (this._copy.parentNode !== parent || (header && this._header.lastChild !== this._copy)) {
        if (header) this._header.append(this._copy);
        else root.insertBefore(this._copy, this._body);
      }
    } else this._copy.remove();
    const failed = this._copyState === 'failed';
    this.applyPart(this._status, part('status', codeBlockStatusClass({ failed, variant })));
    const message = this._copyState === 'copied' ? texts.copied : failed ? texts.copyFailedHelp : '';
    if (this._status.textContent !== message || !!this._status.firstElementChild !== failed) {
      if (failed) this._status.replaceChildren(svgIcon(CircleAlert), message);
      else this._status.textContent = message;
    }

    // the code, drawn again only when what it shows changed
    const maxHeight = p.maxHeight;
    this.applyPart(
      this._body,
      part('body', codeBlockBodyClass({ wrap: p.wrap == null ? undefined : !!p.wrap, floating: !header && copyable, variant }), maxHeight == null || maxHeight === '' ? undefined : { maxHeight: typeof maxHeight === 'number' ? `${maxHeight}px` : String(maxHeight) })
    );
    this._code.className = codeBlockCodeClass(p.wrap == null ? undefined : !!p.wrap);
    const language = active?.language ?? p.language;
    const numbers = p.lineNumbers;
    const marks = p.highlightLines;
    const sig = JSON.stringify([text, language, numbers, marks, variant, p.classNames, p.styles]);
    if (sig !== this._shown) {
      this._shown = sig;
      const lines = codeLines(highlightCode(text, language));
      const marked = lineSet(marks);
      const start = lineStart(numbers);
      const showNumbers = start !== null;
      const first = start ?? 1;
      const width = codeBlockNumberWidth(first + lines.length - 1);
      const rows = lines.map((tokens, i) => {
        const hot = marked.has(i + 1);
        const line = h('span');
        this.applyPart(line, part('line', codeBlockLineClass({ highlighted: hot, variant })));
        if (showNumbers) {
          const n = h('span', { attrs: { 'aria-hidden': 'true' } });
          this.applyPart(n, part('lineNumber', codeBlockLineNumberClass(variant), { width }));
          n.textContent = String(first + i);
          line.append(n);
        }
        const content = h(hot ? 'mark' : 'span', { className: hot ? CODE_BLOCK_MARK : 'min-w-0' });
        // text nodes only: the code is never parsed as markup
        for (const t of tokens) content.append(t.type === 'plain' ? document.createTextNode(t.text) : h('span', { className: codeTokenClass(t.type, variant) }, [t.text]));
        line.append(content);
        return line;
      });
      this._code.replaceChildren(...rows);
    }

    // the code area: a tab panel, or (without tabs) a named region while its code does not fit
    this._scrollable = codeBlockScrollable(this._body);
    if (items.length) setAttrs(this._body, { id: `${this._id}-panel`, role: 'tabpanel', 'aria-labelledby': `${this._id}-tab-${keyIndex(items, active)}`, 'aria-label': null, tabindex: '0' });
    else if (this._scrollable) {
      const named = title != null && title !== '' ? `${texts.region} ${String(title)}` : texts.region;
      setAttrs(this._body, { id: null, role: 'region', 'aria-labelledby': null, 'aria-label': named, tabindex: '0' });
    } else setAttrs(this._body, { id: null, role: null, 'aria-labelledby': null, 'aria-label': null, tabindex: null });
  }
}

EuiCodeBlock.define('eui-code-block');
