import { ImageIcon } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, ReactNode } from 'react';

/** Size of a placeholder shape: a preset or pixels. */
export type SkeletonSize = 'large' | 'default' | 'small' | number;

/** A CSS width: pixels or any CSS length. */
export type SkeletonWidth = number | string;

/** Avatar options of a Skeleton. */
export interface SkeletonAvatarOptions {
  /** Avatar size. @default 'large' */
  size?: SkeletonSize;
  /** Avatar shape; circle when there is a title and paragraph, otherwise square */
  shape?: 'circle' | 'square';
}

/** Title options of a Skeleton. */
export interface SkeletonTitleOptions {
  /** Title width. @default '38%' ('50%' with an avatar) */
  width?: SkeletonWidth;
}

/** Paragraph options of a Skeleton. */
export interface SkeletonParagraphOptions {
  /** Number of lines. @default 3 (2 with an avatar and a title) */
  rows?: number;
  /** Width of the last line, or one width per line */
  width?: SkeletonWidth | SkeletonWidth[];
}

/** Parts of a Skeleton (classNames / styles keys; data-slot="skeleton-<part>"). */
export type SkeletonPart = 'root' | 'avatar' | 'content' | 'title' | 'paragraph' | 'line';

export interface SkeletonProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'className' | 'style' | 'children'>, PartProps<SkeletonPart> {
  /** true = placeholder, false = children. @default true */
  loading?: boolean;
  /** Shimmer animation. @default false */
  active?: boolean;
  /** Avatar circle on the left. @default false */
  avatar?: boolean | SkeletonAvatarOptions;
  /** Title line. @default true */
  title?: boolean | SkeletonTitleOptions;
  /** Paragraph lines; width per row or of the last row. @default true */
  paragraph?: boolean | SkeletonParagraphOptions;
  /** Rounded lines. @default false */
  round?: boolean;
  /** Real content, shown when loading={false} */
  children?: ReactNode;
  /** This component's texts ({ loading }: what screen readers hear while it loads); also through ConfigProvider */
  locale?: ComponentLocaleProp<'Skeleton'>;
}

/** Parts of Skeleton.Image (data-slot="skeleton-image" / "skeleton-image-icon"). */
export type SkeletonImagePart = 'root' | 'icon';

/** Props shared by Skeleton.Avatar / Button / Input / Image / Node. */
export interface SkeletonElementProps<P extends string = 'root'> extends Omit<HTMLAttributes<HTMLSpanElement>, 'className' | 'style'>, PartProps<P> {
  /** Shimmer animation. @default false */
  active?: boolean;
}

/** Skeleton.Avatar */
export interface SkeletonAvatarProps extends SkeletonElementProps {
  /** Size. @default 'default' */
  size?: SkeletonSize;
  /** Shape. @default 'circle' */
  shape?: 'circle' | 'square';
}

/** Skeleton.Button */
export interface SkeletonButtonProps extends SkeletonElementProps {
  /** Size. @default 'default' */
  size?: SkeletonSize;
  /** Shape. @default 'default' */
  shape?: 'default' | 'circle' | 'round';
  /** Full width. @default false */
  block?: boolean;
}

/** Skeleton.Input */
export interface SkeletonInputProps extends SkeletonElementProps {
  /** Size. @default 'default' */
  size?: SkeletonSize;
  /** Full width. @default false */
  block?: boolean;
}

/** Skeleton.Image */
export type SkeletonImageProps = SkeletonElementProps<SkeletonImagePart>;

/** Skeleton.Node */
export interface SkeletonNodeProps extends SkeletonElementProps {
  /** Content inside the placeholder, e.g. an icon */
  children?: ReactNode;
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { Image: ImageIcon };

const block = (active: boolean | undefined, extra?: string) => cx('bg-skeleton dark:bg-skeleton-dark', active && 'skeleton-active', extra);
const px = (v: SkeletonWidth | undefined) => (typeof v === 'number' ? `${v}px` : v);

const SIZES: Record<string, number> = { small: 24, default: 32, large: 40 };
const DEFAULT_LOCALE = { loading: 'Loading…' };
const sizePx = (size: SkeletonSize) => (typeof size === 'number' ? size : (SIZES[size] ?? SIZES.default));

/**
 * Placeholder shapes shown while content loads.
 *
 * @param {boolean} loading     when false, renders children instead
 * @param {boolean} active      shimmer animation
 * @param {boolean|{size?, shape?}} avatar
 * @param {boolean|{width?}} title
 * @param {boolean|{rows?, width?}} paragraph   width may be one value or one per row
 * @param {boolean} round       rounded bars
 * @param {object} classNames / styles   class / style per part: root, avatar, content, title, paragraph, line
 *                                       (parts carry data-slot="skeleton-<part>")
 * @param {object} locale       { loading }: the one text screen readers hear while it loads
 * The root stays when loading turns false (aria-busy="false", display: contents around the children), so
 * the switch to the real content is announced; the shapes are aria-hidden.
 * Defaults for every Skeleton can come from <ConfigProvider components={{ Skeleton: {...} }}>; the shapes
 * below use 'Skeleton.Avatar', 'Skeleton.Button', ... keys.
 */
export default function Skeleton(props: SkeletonProps): ReactNode {
  const {
    loading = true,
    active = false,
    avatar = false,
    title = true,
    paragraph = true,
    round = false,
    locale: localeProp,
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Skeleton', props);
  const locale = useComponentLocale('Skeleton', DEFAULT_LOCALE, localeProp);
  // the same element in both states, so assistive tech sees aria-busy go from true to false
  if (!loading) {
    return (
      <div aria-busy="false" aria-live="polite" {...rest} data-slot="skeleton" className="contents">
        {children}
      </div>
    );
  }
  const slot = slots('skeleton', { className, style, classNames, styles });

  const avatarOpts: SkeletonAvatarOptions = typeof avatar === 'object' ? avatar : {};
  const titleOpts: SkeletonTitleOptions = typeof title === 'object' ? title : {};
  const paraOpts: SkeletonParagraphOptions = typeof paragraph === 'object' ? paragraph : {};
  // defaults: 3 rows, or 2 when there is an avatar and a title
  const rows = paraOpts.rows ?? (avatar && title ? 2 : 3);
  const rowWidth = (i: number) => {
    if (Array.isArray(paraOpts.width)) return px(paraOpts.width[i]);
    if (paraOpts.width !== undefined) return i === rows - 1 ? px(paraOpts.width) : undefined;
    return i === rows - 1 && rows > 1 ? '61%' : undefined;
  };
  const bar = cx(round ? 'rounded-full' : 'rounded');
  // one class string for every line, not one merge per line
  const lineCls = slot.cls('line', block(active, cx('h-4', bar)));
  const lineSty = styles?.line;

  return (
    <div aria-busy="true" aria-live="polite" {...rest} {...slot('root', 'flex gap-4')}>
      <span className="sr-only">{locale.loading}</span>
      {avatar && (
        <SkeletonAvatar
          active={active}
          size={avatarOpts.size ?? 'large'}
          shape={avatarOpts.shape ?? (paragraph && title ? 'circle' : 'square')}
          className={classNames?.avatar}
          style={styles?.avatar}
        />
      )}
      <div aria-hidden="true" {...slot('content', 'min-w-0 flex-1')}>
        {title && <div {...slot('title', block(active, cx('h-4', bar)), { width: px(titleOpts.width) ?? (avatar ? '50%' : '38%') })} />}
        {paragraph && (
          <div {...slot('paragraph', cx('space-y-4', title && 'mt-6'))}>
            {Array.from({ length: rows }, (_, i) => (
              <div key={i} data-slot="skeleton-line" className={lineCls} style={{ width: rowWidth(i) ?? '100%', ...lineSty }} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/*
 * The shapes on their own are aria-hidden: the page part they stand in for should carry aria-busy and one
 * "Loading…" text (a Skeleton does that for its own shapes).
 */

/** Round or square placeholder for an Avatar. */
function SkeletonAvatar(props: SkeletonAvatarProps) {
  const { active, size = 'default', shape = 'circle', className, style, classNames, styles, ...rest } = useComponentProps('Skeleton.Avatar', props);
  const slot = slots('skeleton-avatar', { className, style, classNames, styles });
  const s = sizePx(size);
  return <span aria-hidden="true" {...rest} {...slot('root', block(active, cx('inline-block shrink-0', shape === 'square' ? 'rounded-md' : 'rounded-full')), { width: s, height: s })} />;
}

/** Placeholder for a Button. */
function SkeletonButton(props: SkeletonButtonProps) {
  const { active, size = 'default', shape = 'default', block: full = false, className, style, classNames, styles, ...rest } = useComponentProps('Skeleton.Button', props);
  const slot = slots('skeleton-button', { className, style, classNames, styles });
  const h = sizePx(size);
  return (
    <span
      aria-hidden="true"
      {...rest}
      {...slot('root', block(active, cx('inline-block', shape === 'circle' || shape === 'round' ? 'rounded-full' : 'rounded-md')), {
        height: h,
        width: full ? '100%' : shape === 'circle' ? h : h * 2,
      })}
    />
  );
}

/** Placeholder for an Input. */
function SkeletonInput(props: SkeletonInputProps) {
  const { active, size = 'default', block: full = false, className, style, classNames, styles, ...rest } = useComponentProps('Skeleton.Input', props);
  const slot = slots('skeleton-input', { className, style, classNames, styles });
  const h = sizePx(size);
  return <span aria-hidden="true" {...rest} {...slot('root', block(active, 'inline-block rounded-md'), { height: h, width: full ? '100%' : h * 5 })} />;
}

/** Placeholder for an image. Parts: root, icon. */
function SkeletonImage(props: SkeletonImageProps) {
  const { active, className, style, classNames, styles, ...rest } = useComponentProps('Skeleton.Image', props);
  const slot = slots('skeleton-image', { className, style, classNames, styles });
  const { Image: ImageIcon } = useIcons(ICONS);
  return (
    <span aria-hidden="true" {...rest} {...slot('root', block(active, 'inline-flex size-24 items-center justify-center rounded-md text-ink/20 dark:text-ink-dark/20'))}>
      <ImageIcon className={slot.cls('icon', 'size-8')} style={slot.sty('icon')} data-slot="skeleton-image-icon" />
    </span>
  );
}

/** Placeholder with any content inside (e.g. an icon). */
function SkeletonNode(props: SkeletonNodeProps) {
  const { active, className, style, classNames, styles, children, ...rest } = useComponentProps('Skeleton.Node', props);
  const slot = slots('skeleton-node', { className, style, classNames, styles });
  return (
    <span aria-hidden="true" {...rest} {...slot('root', block(active, 'inline-flex size-24 items-center justify-center rounded-md text-ink/25 dark:text-ink-dark/25'))}>
      {children}
    </span>
  );
}

Skeleton.Avatar = SkeletonAvatar;
Skeleton.Button = SkeletonButton;
Skeleton.Input = SkeletonInput;
Skeleton.Image = SkeletonImage;
Skeleton.Node = SkeletonNode;
