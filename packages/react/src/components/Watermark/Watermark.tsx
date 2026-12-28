import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { HTMLAttributes, ReactNode, RefObject } from 'react';

/** Text style of a Watermark. */
export interface WatermarkFont {
  /** Text color; keep it faint (alpha about 0.1 or less) so the content under it stays readable. @default faint black, or faint white in dark mode */
  color?: string;
  /** Font size (px). @default 16 */
  fontSize?: number;
  /** CSS font-weight. @default 'normal' */
  fontWeight?: string | number;
  /** CSS font-style. @default 'normal' */
  fontStyle?: string;
  /** CSS font-family. @default the font of the surrounding text */
  fontFamily?: string;
}

/** Parts of a Watermark (classNames / styles keys; data-slot="watermark-<part>"). */
export type WatermarkPart = 'root' | 'layer';

export interface WatermarkProps extends Omit<HTMLAttributes<HTMLDivElement>, 'content' | 'className' | 'style' | 'children'>, PartProps<WatermarkPart> {
  /** Mark text; an array gives one line per item */
  content?: string | string[];
  /** What the mark means, read once by screen readers before the content; '' reads nothing. @default the content text */
  label?: string;
  /** Image URL instead of text (transparent PNG / SVG) */
  image?: string;
  /** Width of one mark (px). @default the text size; image 120 */
  width?: number;
  /** Height of one mark (px). @default the text size; image 64 */
  height?: number;
  /** Tilt in degrees. @default -22 */
  rotate?: number;
  /** Space between marks [x, y] (px). @default [100, 100] */
  gap?: [number, number];
  /** Shift of the pattern from the top left [x, y] (px). @default [0, 0] */
  offset?: [number, number];
  /** Text style. Default color: faint black, or faint white in dark mode. @default { fontSize: 16 } */
  font?: WatermarkFont;
  /** Layer of the marks above the content. @default 9 */
  zIndex?: number;
  /** Content to mark; the layer does not block clicks */
  children?: ReactNode;
}

interface TileInput {
  lines: string[];
  img: HTMLImageElement | null;
  width: number | undefined;
  height: number | undefined;
  rotate: number;
  gap: [number, number];
  font: WatermarkFont;
  color: string;
  family: string;
}

interface Tile {
  url: string;
  w: number;
  h: number;
}

/** True while the element sits inside a `.dark` ancestor; follows class changes on <html>. */
function useDarkAncestor(ref: RefObject<HTMLElement | null>): boolean {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const check = () => setDark(!!ref.current?.closest('.dark'));
    check();
    const mo = new MutationObserver(check);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => mo.disconnect();
  }, [ref]);
  return dark;
}

/** Loads an image for drawing on the canvas; null until it is ready (or when it fails). */
function useImage(src: string | undefined): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!src) {
      setImg(null);
      return undefined;
    }
    let live = true;
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => live && setImg(el);
    el.onerror = () => live && setImg(null);
    el.src = src;
    return () => {
      live = false;
    };
  }, [src]);
  return img;
}

/**
 * Draws one tile: the content twice, staggered, so the repeat forms a diagonal pattern.
 * Returns { url, w, h } in CSS px, or null when there is nothing to draw.
 */
function drawTile({ lines, img, width, height, rotate, gap, font, color, family }: TileInput): Tile | null {
  if (!lines.length && !img) return null;
  const ratio = window.devicePixelRatio || 1;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const fontSize = font.fontSize ?? 16;
  const cssFont = `${font.fontStyle ?? 'normal'} ${font.fontWeight ?? 'normal'} ${fontSize}px ${font.fontFamily ?? family}`;
  ctx.font = cssFont;
  const lineH = fontSize * 1.4;
  const w = width ?? (img ? 120 : Math.ceil(Math.max(...lines.map((l) => ctx.measureText(l).width))));
  const h = height ?? (img ? 64 : Math.ceil(lines.length * lineH));
  const cellW = w + gap[0];
  const cellH = h + gap[1];
  canvas.width = cellW * 2 * ratio;
  canvas.height = cellH * 2 * ratio;
  ctx.scale(ratio, ratio);

  const draw = (cx: number, cy: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((rotate * Math.PI) / 180);
    if (img) ctx.drawImage(img, -w / 2, -h / 2, w, h);
    else {
      ctx.font = cssFont;
      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      lines.forEach((line, i) => ctx.fillText(line, 0, (i - (lines.length - 1) / 2) * lineH));
    }
    ctx.restore();
  };
  draw(cellW / 2, cellH / 2);
  draw(cellW * 1.5, cellH * 1.5);
  return { url: canvas.toDataURL(), w: cellW * 2, h: cellH * 2 };
}

/**
 * Repeats a faint, tilted text or image over its children, e.g. "RAHASIA" or the viewer's name and
 * the date over a document, so screenshots can be traced back. The layer ignores the mouse, and
 * comes back when someone deletes or hides it with the browser's developer tools. It is a light
 * deterrent, not protection: keep secret data on the server. Screen readers hear the meaning once
 * (`label`, by default the content text), and the marks are printed too.
 *
 * @param {string|string[]} content   text; an array gives one line per item
 * @param {string} label              read by screen readers before the content (default: the content text; '' for none)
 * @param {string} image              image URL instead of text (use a transparent PNG / SVG)
 * @param {number} width / height     size of one mark in px (default: the text size, or 120 x 64 for an image)
 * @param {number} rotate             degrees (default -22)
 * @param {[number, number]} gap      space between marks in px (default [100, 100])
 * @param {[number, number]} offset   shift of the pattern from the top left in px
 * @param {{ color?, fontSize?, fontWeight?, fontStyle?, fontFamily? }} font   default color: a faint
 *                                    black, or a faint white inside dark mode
 * @param {number} zIndex             default 9
 * @param {object} classNames / styles   class / style per part: root, layer (the repeated marks)
 *                                    (data-slot="watermark-<part>")
 * Defaults for every Watermark can come from <ConfigProvider components={{ Watermark: {...} }}>.
 */
export default function Watermark(props: WatermarkProps) {
  const {
  children,
  content,
  label,
  image,
  width,
  height,
  rotate = -22,
  gap = [100, 100],
  offset = [0, 0],
  font = {},
  zIndex = 9,
  className,
  style,
  classNames,
  styles,
  ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Watermark', props);
  const slot = slots('watermark', { className, style, classNames, styles });
  const boxRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const dark = useDarkAncestor(boxRef);
  const img = useImage(image);
  const [tile, setTile] = useState<Tile | null>(null);
  const [ox, oy] = offset;

  const lines = content == null ? [] : (Array.isArray(content) ? content : [content]).map(String);
  // faint enough that dim text under the marks keeps its contrast
  const color = font.color ?? (dark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)');
  const srText = label ?? lines.join(', ');
  const key = JSON.stringify([lines, !!img, image, width, height, rotate, gap, font, color]);

  useEffect(() => {
    const family = boxRef.current ? getComputedStyle(boxRef.current).fontFamily : 'sans-serif';
    setTile(drawTile({ lines, img: image ? img : null, width, height, rotate, gap, font, color, family }));
  }, [key, img]); // eslint-disable-line react-hooks/exhaustive-deps -- `key` sums up every input

  // Put the layer back if it is removed, hidden or restyled from outside React. Layout effect: the
  // old observer is disconnected in the same commit that applies React's own style changes, so it
  // never undoes them.
  useLayoutEffect(() => {
    const box = boxRef.current;
    const layer = layerRef.current;
    if (!box || !layer) return undefined;
    const savedStyle = layer.getAttribute('style');
    const savedClass = layer.getAttribute('class');
    const repair = () => {
      if (layer.parentNode !== box) box.appendChild(layer);
      if (layer.getAttribute('style') !== savedStyle) layer.setAttribute('style', String(savedStyle));
      if (layer.getAttribute('class') !== savedClass) layer.setAttribute('class', String(savedClass));
      if (layer.hasAttribute('hidden')) layer.removeAttribute('hidden');
    };
    const mo = new MutationObserver(repair);
    mo.observe(box, { childList: true });
    mo.observe(layer, { attributes: true });
    return () => mo.disconnect();
  }, [tile, zIndex, ox, oy]); // eslint-disable-line react-hooks/exhaustive-deps -- re-read the layer's style whenever React changes it

  return (
    <div {...rest} ref={boxRef} {...slot('root', 'relative')}>
      {srText && <span className="sr-only">{srText}</span>}
      {children}
      {tile && (
        <div
          ref={layerRef}
          aria-hidden="true"
          {...slot('layer', 'pointer-events-none absolute inset-0', {
            zIndex,
            backgroundImage: `url(${tile.url})`,
            backgroundRepeat: 'repeat',
            backgroundSize: `${tile.w}px ${tile.h}px`,
            backgroundPosition: `${ox}px ${oy}px`,
            // browsers drop background images when printing unless told otherwise
            printColorAdjust: 'exact',
            WebkitPrintColorAdjust: 'exact',
          })}
        />
      )}
    </div>
  );
}
