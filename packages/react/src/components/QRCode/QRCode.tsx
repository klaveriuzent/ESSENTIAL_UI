import { useMemo } from 'react';
import { useNow } from '../../lib/useNow.ts';
import { CircleCheck, Loader2, RotateCcw } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { encodeQR, modulesToPath } from '@klaveriuzent/essential-ui-core/QRCode/qrUtils.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, ReactNode } from 'react';
import type { QRErrorLevel } from '@klaveriuzent/essential-ui-core/QRCode/qrUtils.js';

export type { QRErrorLevel };

/** Parts of a QRCode (classNames / styles keys; data-slot="qrcode-<part>"). */
export type QRCodePart = 'root' | 'code' | 'icon' | 'status' | 'refresh' | 'wrapper' | 'caption' | 'timer' | 'extend';

/** Layer over a QRCode. */
export type QRCodeStatus = 'active' | 'loading' | 'expired' | 'scanned';

export interface QRCodeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children' | 'color'>, PartProps<QRCodePart> {
  /** Text or link to encode (UTF-8) */
  value?: string;
  /** Size (px). @default 160 */
  size?: number;
  /** How much damage it survives: L 7%, M 15%, Q 25%, H 30%. With an icon: H by default, and never below Q. @default 'M' */
  errorLevel?: QRErrorLevel;
  /** Dark module color; keep dark on light for scanners. @default '#000000' */
  color?: string;
  /** Background color. @default '#ffffff' */
  bgColor?: string;
  /** White framed box. @default true */
  bordered?: boolean;
  /** Image URL in the middle */
  icon?: string;
  /** Size of the image in the middle (px); kept to at most 30% of `size`. @default 40 */
  iconSize?: number;
  /** Blank margin around the code, in modules; scanners need 4. @default 4 */
  margin?: number;
  /** Layer over the code. @default 'active' */
  status?: QRCodeStatus;
  /** Refresh button when the status is expired */
  onRefresh?: () => void;
  /** When the code stops working (Date or ms timestamp): shows the time left under the code and turns `active` into `expired` when it runs out */
  expiresAt?: Date | number;
  /** How long before `expiresAt` the warning and the Extend button show up (ms). @default 120000 */
  warnBefore?: number;
  /** Extend button in the warning time; give `expiresAt` a later time in it */
  onExtend?: () => void;
  /** The value as text under the code (a link when it is an http(s) URL), for people who cannot scan. @default false */
  showValue?: boolean;
  /** Text under the code, e.g. what the code opens; shown instead of the value */
  caption?: ReactNode;
  /** Texts: label, expired, refresh, scanned, loading, tooLong, expiresIn, expiring, extend */
  locale?: ComponentLocaleProp<'QRCode'>;
  /** Name for screen readers; best when it says where the code leads, e.g. "QR code to the PO page". @default "QR code" */
  'aria-label'?: string;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleCheck, Loader2, RotateCcw };

const DEFAULT_LOCALE = {
  label: 'QR code',
  expired: 'QR code expired',
  refresh: 'Refresh',
  scanned: 'Scanned',
  loading: 'Loading',
  tooLong: 'Text too long for a QR code',
  expiresIn: (time: string) => `Valid for ${time}`,
  expiring: 'QR code expires soon',
  extend: 'Extend',
};

const LEVELS: QRErrorLevel[] = ['L', 'M', 'Q', 'H'];

/** m:ss, or h:mm:ss from one hour on. */
function clock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

/**
 * QR code drawn as SVG (sharp at any size, prints well).
 *
 * @param {string} value          text or link to encode (UTF-8)
 * @param {number} size           px, default 160
 * @param {'L'|'M'|'Q'|'H'} errorLevel   how much damage it survives (7 / 15 / 25 / 30%); default M,
 *                                H when an icon covers the middle (never below Q with an icon)
 * @param {string} color          dark modules (default #000; keep it dark on light for scanners)
 * @param {string} bgColor        background (default #fff)
 * @param {boolean} bordered      white box with a border around it (default true)
 * @param {string} icon           image URL shown in the middle
 * @param {number} iconSize       px, default 40, at most 30% of size
 * @param {number} margin         quiet zone in modules (default 4, what scanners need)
 * @param {'active'|'expired'|'loading'|'scanned'} status   overlay over the code
 * @param {() => void} onRefresh  "Refresh" button on an expired code
 * @param {Date|number} expiresAt when the code stops working: time left under the code, `active` becomes `expired` at the end
 * @param {number} warnBefore     ms before expiresAt that the warning and the Extend button show (default 2 minutes)
 * @param {() => void} onExtend   "Extend" button in the warning time
 * @param {boolean} showValue     the value as text (or a link) under the code
 * @param {ReactNode} caption     own text under the code instead of the value
 * @param {object} classNames / styles   class / style per part: root, code (the svg), icon, status (the overlay),
 *                                refresh, wrapper (around the code and the text under it), caption, timer, extend
 *                                (data-slot="qrcode-<part>")
 * The status is read out through a live region that is always in the page, so a change is announced once.
 * Defaults for every QRCode can come from <ConfigProvider components={{ QRCode: {...} }}>.
 */
export default function QRCode(props: QRCodeProps) {
  const {
  value = '',
  size = 160,
  errorLevel,
  color = '#000000',
  bgColor = '#ffffff',
  bordered = true,
  icon,
  iconSize = 40,
  margin,
  status: statusProp = 'active',
  onRefresh,
  expiresAt,
  warnBefore = 120000,
  onExtend,
  showValue = false,
  caption,
  locale: localeProp,
  className,
  style,
  classNames,
  styles,
  'aria-label': ariaLabel,
  ...rest // id, data-* reach the root element
  } = useComponentProps('QRCode', props);
  const slot = slots('qrcode', { className, style, classNames, styles });
  const { CircleCheck, Loader2, RotateCcw } = useIcons(ICONS);
  const locale = useComponentLocale('QRCode', DEFAULT_LOCALE, localeProp);
  // an icon hides modules: H by default, never below Q
  const level: QRErrorLevel = icon ? (errorLevel && LEVELS.indexOf(errorLevel) >= 2 ? errorLevel : errorLevel ? 'Q' : 'H') : (errorLevel ?? 'M');
  const expiry = expiresAt == null ? NaN : +expiresAt;
  const timed = Number.isFinite(expiry);
  const now = useNow(1000, timed && statusProp === 'active');
  const left = timed ? expiry - now : Infinity;
  const status: QRCodeStatus = statusProp === 'active' && left <= 0 ? 'expired' : statusProp;
  const warning = status === 'active' && left <= warnBefore;
  const announce = status === 'loading' ? locale.loading : status === 'expired' ? locale.expired : status === 'scanned' ? locale.scanned : warning ? locale.expiring : '';
  const qr = useMemo(() => {
    try {
      return encodeQR(value, { errorLevel: level });
    } catch {
      return null; // too long for any version
    }
  }, [value, level]);
  const quiet = margin ?? 4;
  const span = (qr?.size ?? 21) + quiet * 2;
  const iconModules = (Math.min(iconSize, size * 0.3) / size) * span;
  const at = (span - iconModules) / 2;

  const isLink = /^https?:\/\//i.test(value);
  const under = caption ?? (showValue && value ? isLink ? <a href={value} target="_blank" rel="noreferrer" className="text-primary-strong underline underline-offset-2 dark:text-primary-light">{value}</a> : value : null);

  const code = (
    <div aria-busy={status === 'loading' || undefined} {...(under != null || timed ? {} : rest)} {...slot('root', cx('relative inline-flex shrink-0 overflow-hidden', bordered && 'rounded-lg border border-line p-2 dark:border-line-dark'), { background: bgColor })}>
      {qr ? (
        <svg
          role="img"
          aria-label={ariaLabel ?? locale.label}
          aria-hidden={status !== 'active' || undefined}
          width={size}
          height={size}
          viewBox={`0 0 ${span} ${span}`}
          shapeRendering="crispEdges"
          // wider than the screen: it shrinks. Not max-w-full: a table cell or flex row would squeeze it until it cannot be scanned
          {...slot('code', 'block h-auto max-w-[calc(100vw-4rem)]')}
        >
          <rect width={span} height={span} fill={bgColor} />
          <path d={modulesToPath(qr.modules, quiet)} fill={color} />
          {icon && (
            <>
              <rect x={at - 0.5} y={at - 0.5} width={iconModules + 1} height={iconModules + 1} rx={1} fill={bgColor} />
              <image href={icon} x={at} y={at} width={iconModules} height={iconModules} preserveAspectRatio="xMidYMid meet" {...slot('icon')} />
            </>
          )}
        </svg>
      ) : (
        <div role="img" aria-label={locale.tooLong} {...slot('code', 'flex max-w-[calc(100vw-4rem)] items-center justify-center p-3 text-center text-xs text-danger', { width: size, height: size })}>
          {locale.tooLong}
        </div>
      )}

      <span role="status" className="sr-only">
        {announce}
      </span>
      {status !== 'active' && (
        <div {...slot('status', 'absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/95 text-sm text-ink')}>
          {status === 'loading' && (
            <>
              <Loader2 className="size-6 animate-spin text-primary" />
            </>
          )}
          {status === 'expired' && (
            <>
              <span className="font-medium" aria-hidden="true">
                {locale.expired}
              </span>
              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  {...slot(
                    'refresh',
                    'flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-primary-strong transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none'
                  )}
                >
                  <RotateCcw className="size-4" />
                  {locale.refresh}
                </button>
              )}
            </>
          )}
          {status === 'scanned' && (
            <>
              <CircleCheck className="size-7 text-success" />
              <span className="font-medium" aria-hidden="true">
                {locale.scanned}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );

  if (under == null && !timed) return code;
  return (
    <div {...rest} {...slot('wrapper', 'inline-flex max-w-full flex-col items-center gap-2')}>
      {code}
      {under != null && <div {...slot('caption', 'text-center text-sm break-all text-ink/70 dark:text-ink-dark/70', { maxWidth: size + (bordered ? 18 : 0) })}>{under}</div>}
      {timed && status === 'active' && (
        <div {...slot('timer', cx('flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm', warning ? 'font-medium text-ink dark:text-ink-dark' : 'text-ink/70 dark:text-ink-dark/70'))}>
          <span className="tabular-nums">{locale.expiresIn(clock(left))}</span>
          {warning && onExtend && (
            <button
              type="button"
              onClick={onExtend}
              {...slot(
                'extend',
                'cursor-pointer rounded-md px-2 py-1 font-medium text-primary-strong transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none dark:text-primary-light'
              )}
            >
              {locale.extend}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
