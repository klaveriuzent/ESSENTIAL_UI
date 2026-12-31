/*
 * Built-in icons by name, for icon="plus" style attributes.
 *
 * Only the shapes the elements draw anyway (close ×, chevrons, spinner, ...) are here from the start.
 * The first name that is not among them loads the full icon set (core icons.js) with a dynamic
 * import(); until it arrives icon() returns an empty <svg> of the right size, which is filled in place
 * (or removed, for a name that does not exist), so the elements need not render again.
 * In dist/ the full set is a file of its own next to the bundle, essential-ui-wc-icons.js (see
 * vite.config.js), fetched from the same folder only when a page uses such a name.
 * Components that draw a fixed icon import that shape from the core package and call svgIcon() instead.
 */
import {
  ArrowDown,
  BellOff,
  Calendar,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ChevronUp,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock,
  Copy,
  Eye,
  EyeOff,
  File,
  Filter,
  Inbox,
  Info,
  Loader2,
  Maximize,
  MessagesSquare,
  Minimize,
  Minus,
  Paperclip,
  Pin,
  Plus,
  Reply,
  RotateCcw,
  Search,
  Send,
  X,
} from '@klaveriuzent/essential-ui-core/icons.js';
import { svgIcon } from './dom.ts';
import type { IconShapes, SvgIconOptions } from './dom.ts';

/** Icons known so far: the ones the elements use, then every icon once the full set is loaded. */
const known: Record<string, IconShapes | undefined> = {
  ArrowDown, BellOff, Calendar, Check, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ChevronUp,
  CircleAlert, CircleCheck, CircleX, Clock, Copy, Eye, EyeOff, File, Filter, Inbox, Info, Loader2, Maximize, MessagesSquare,
  Minimize, Minus, Paperclip, Pin, Plus, Reply, RotateCcw, Search, Send, X,
};

/** 'chevron-down', 'chevronDown' or 'ChevronDown' -> 'ChevronDown' */
const pascal = (name: string) => name.replace(/(^|[-_\s]+)(\w)/g, (_: string, __: string, c: string) => c.toUpperCase());

let loading: Promise<void> | null = null;
let loaded = false;
/** empty <svg> placeholders handed out before the full set arrived, with the icon name they wait for */
const waiting = new Map<SVGSVGElement, string>();

const warned = new Set<string>();
/** Says once per name that there is no such icon (a typo is easy to miss: nothing is drawn). */
function warnUnknown(name: string): void {
  if (warned.has(name)) return;
  warned.add(name);
  console.warn(`essential-ui: there is no icon named "${name}"`);
}

/**
 * Names of the built-in icons known so far: every icon once loadIcons() is done (the same array is
 * filled in place), before that only the ones the elements use.
 */
export const iconNames: string[] = Object.keys(known);

/**
 * Loads the full icon set (once). icon="name" calls it by itself; call it before iconShapes() /
 * iconNames when they must know every icon.
 */
export function loadIcons(): Promise<void> {
  return (loading ??= import('@klaveriuzent/essential-ui-core/icons.js').then(
    (all) => {
      Object.assign(known, all);
      loaded = true;
      iconNames.splice(0, iconNames.length, ...Object.keys(all));
      for (const [svg, name] of waiting) {
        const found = known[name];
        if (found) svg.append(...svgIcon(found).childNodes);
        else {
          warnUnknown(name);
          svg.remove();
        }
      }
      waiting.clear();
    },
    (err: unknown) => {
      loading = null; // try again on the next unknown name
      console.error('essential-ui: the icon set could not be loaded', err);
    },
  ));
}

/**
 * The shapes of a built-in icon, or null when there is none with that name (or, before loadIcons()
 * is done, when it is not one of the icons the elements use; the full set starts loading then).
 */
export function iconShapes(name: string): IconShapes | null {
  const found = known[pascal(String(name))];
  if (!found && !loaded) void loadIcons();
  return found ?? null;
}

/**
 * A built-in icon as an <svg>, or null for an unknown name. A name that needs the full icon set
 * gives an empty <svg> at once, filled when the set has loaded (removed if there is no such icon).
 */
export function icon(name: string, options?: SvgIconOptions): SVGSVGElement | null {
  const found = iconShapes(name);
  if (found) return svgIcon(found, options);
  if (loaded) {
    warnUnknown(name);
    return null;
  }
  const placeholder = svgIcon([], options);
  waiting.set(placeholder, pascal(String(name)));
  return placeholder;
}
