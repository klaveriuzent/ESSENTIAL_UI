import { useEffect, useRef, useState } from 'react';
import { AFFIX_MAX_COVERAGE, affixState, reserveScrollRoom } from '@klaveriuzent/essential-ui-core/Affix/affix.js';
import type { AffixState } from '@klaveriuzent/essential-ui-core/Affix/affix.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';

/** Parts (classNames / styles keys; data-slot="affix-<part>"): root keeps the place, affix is what sticks. */
export type AffixPart = 'root' | 'affix';

export interface AffixProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'onChange'>, PartProps<AffixPart> {
  /** Stick when the content reaches this distance (px) from the top of the scroll area. @default 0 when offsetBottom is not set */
  offsetTop?: number;
  /** Stick when the content reaches this distance (px) from the bottom of the scroll area. */
  offsetBottom?: number;
  /** The scroll area. @default () => window */
  target?: () => HTMLElement | Window | null;
  /** The content started or stopped sticking. */
  onChange?: (affixed: boolean) => void;
  /** Stacking order while stuck. @default 10 */
  zIndex?: number;
  /**
   * The largest share (0–1) of the scroll area the stuck content may cover. Larger content (e.g. zoomed in on a
   * phone) scrolls with the page instead, so it never hides most of the screen. 1: always stick. @default 0.25
   */
  maxCoverage?: number;
  children?: ReactNode;
}

const windowRect = () => ({ top: 0, bottom: window.innerHeight, width: window.innerWidth });

/**
 * Keeps its content in view while the page scrolls past it: a toolbar or the Save / Submit buttons of a
 * long form stay at the top (offsetTop) or bottom (offsetBottom) of the screen. The content keeps its
 * width, and its place in the page keeps its height, so nothing jumps. While stuck it reserves its height as the
 * area's scroll-padding, so a field reached with Tab is scrolled clear of it.
 * Defaults for every Affix can come from <ConfigProvider components={{ Affix: {...} }}>.
 */
export default function Affix(props: AffixProps) {
  const { offsetTop, offsetBottom, target, onChange, zIndex = 10, maxCoverage = AFFIX_MAX_COVERAGE, className, style, classNames, styles, children, ...rest } = useComponentProps('Affix', props);
  const slot = slots('affix', { className, style, classNames, styles });
  const rootRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<AffixState & { width?: number; height?: number }>({ affixed: false });
  const latest = useRef({ offsetTop, offsetBottom, target, onChange, maxCoverage });
  latest.current = { offsetTop, offsetBottom, target, onChange, maxCoverage };
  const updateRef = useRef<() => void>(() => {});
  // what onChange last reported; kept apart from the state so onChange runs outside React's render
  const reported = useRef(false);

  // the scroll area, read again after every render so a new target is followed; a passive effect:
  // by then a parent's ref (the usual `target`) is attached too
  const [area, setArea] = useState<HTMLElement | Window | null>(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const next = (latest.current.target ?? (() => window))() ?? window;
    setArea((prev) => (prev === next ? prev : next)); // same area: no new render
  });

  useEffect(() => {
    const root = rootRef.current;
    const box = boxRef.current;
    if (!root || !box || !area) return;
    const update = () => {
      const { offsetTop: t, offsetBottom: b, maxCoverage: m } = latest.current;
      const ph = root.getBoundingClientRect();
      const areaRect = area === window ? windowRect() : (area as HTMLElement).getBoundingClientRect();
      const next = affixState({ top: ph.top, bottom: ph.top + box.offsetHeight, width: ph.width }, areaRect, window.innerHeight, t, b, { maxCoverage: m });
      if (reported.current !== next.affixed) {
        reported.current = next.affixed;
        latest.current.onChange?.(next.affixed);
      }
      setState((prev) => {
        const sized = { ...next, width: ph.width, height: box.offsetHeight };
        return prev.affixed === sized.affixed && prev.top === sized.top && prev.bottom === sized.bottom && prev.width === sized.width && prev.height === sized.height ? prev : sized;
      });
    };
    updateRef.current = update;
    update();
    area.addEventListener('scroll', update, { passive: true });
    if (area !== window) window.addEventListener('scroll', update, { passive: true, capture: true });
    window.addEventListener('resize', update);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    ro?.observe(root);
    ro?.observe(box);
    return () => {
      area.removeEventListener('scroll', update);
      if (area !== window) window.removeEventListener('scroll', update, { capture: true });
      window.removeEventListener('resize', update);
      ro?.disconnect();
    };
  }, [area]);

  // new offsets: place it again
  useEffect(() => updateRef.current(), [offsetTop, offsetBottom, maxCoverage]);

  // while stuck, the scroll area keeps room for it (scroll-padding), so focus is never hidden behind it
  const owner = useRef({});
  const room = state.affixed ? (state.top !== undefined ? { top: (offsetTop ?? 0) + (state.height ?? 0) } : { bottom: (offsetBottom ?? 0) + (state.height ?? 0) }) : null;
  const roomTop = room?.top;
  const roomBottom = room?.bottom;
  useEffect(() => {
    if (!area || (roomTop === undefined && roomBottom === undefined)) return;
    const el = area === window ? document.documentElement : (area as HTMLElement);
    const me = owner.current;
    reserveScrollRoom(el, me, { top: roomTop, bottom: roomBottom });
    return () => reserveScrollRoom(el, me, null);
  }, [area, roomTop, roomBottom]);

  const fixed: CSSProperties | undefined = state.affixed
    ? { position: 'fixed', top: state.top, bottom: state.bottom, width: state.width, zIndex }
    : undefined;
  return (
    // the root stays in the page with the content's height, so its rectangle is the content's normal place
    <div ref={rootRef} {...rest} {...slot('root', '', state.affixed ? { height: state.height } : undefined)}>
      <div ref={boxRef} data-affixed={state.affixed || undefined} {...slot('affix', '', fixed)}>
        {children}
      </div>
    </div>
  );
}
