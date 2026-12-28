import { backgroundLook } from '@klaveriuzent/essential-ui-core/recipes/background.js';
import type { BackgroundFade, BackgroundPart, BackgroundVariant } from '@klaveriuzent/essential-ui-core/recipes/background.js';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';

export type { BackgroundFade, BackgroundPart, BackgroundVariant };

export interface BackgroundProps extends Omit<HTMLAttributes<HTMLDivElement>, 'className' | 'style' | 'children'>, PartProps<BackgroundPart> {
  /** Kind of background. @default 'dots' */
  variant?: BackgroundVariant;
  /**
   * Colors: theme names (primary, info, ...), preset names (blue, purple, ...) or CSS colors.
   * @default patterns and stars: a faint ink color; gradient: primary → info; spotlight: primary; mesh / aurora: several theme colors
   */
  colors?: string[];
  /** Pattern spacing (px) of dots, grid, lines, plus, waves and stars. @default 20 (lines 12, plus 24, stars 240) */
  size?: number;
  /** Strength of the background, 0 to 1. @default 1; a colored pattern 0.5; spotlight 0.45; mesh 0.6; aurora 0.5 */
  opacity?: number;
  /** Where the background fades out. @default 'none' */
  fade?: BackgroundFade;
  /** Fine noise over the colors: true, or a strength 0 to 1. @default false */
  grain?: boolean | number;
  /**
   * Slow movement (stars twinkle, gradient, spotlight, mesh, aurora). Stops when the OS asks for reduced motion.
   * Movement that runs next to content needs a visible pause button on the page (see `paused`). @default false
   */
  animated?: boolean;
  /** Holds the movement where it is; turning it off goes on from there. Bind it to a pause button. @default false */
  paused?: boolean;
  /** A dark veil above the colors so light text on it stays readable: true (0.4) or a strength 0 to 1. @default false */
  scrim?: boolean | number;
  /** Speed of the movement; 2 = twice as fast. @default 1 */
  speed?: number;
  /** Direction in degrees (gradient, lines). @default 135 (lines 45) */
  angle?: number;
  /** Content shown above the background. */
  children?: ReactNode;
}

/**
 * A decorative background behind its children: a dot, grid, line, plus or wave pattern, stars, a
 * gradient, a glow from the top (spotlight), soft color spots (mesh) or slowly moving blurred spots (aurora), optionally faded out at the top, bottom,
 * edges or center, with fine grain. Plain CSS only: nothing is loaded, the layers ignore the mouse
 * and are hidden from screen readers, and movement stops when the OS asks for reduced motion.
 * Give the size with className (e.g. "min-h-64 rounded-lg"); the layers clip themselves to the root's
 * corners, the root itself does not clip, so focus rings and popups of the children stay whole.
 * Hidden in forced colors and in print.
 * Defaults for every Background can come from <ConfigProvider components={{ Background: {...} }}>.
 */
export default function Background(props: BackgroundProps) {
  const {
    variant,
    colors,
    size,
    opacity,
    fade,
    grain,
    animated,
    paused,
    scrim,
    speed,
    angle,
    children,
    className,
    style,
    classNames,
    styles,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Background', props);
  const slot = slots('background', { className, style, classNames, styles });
  const look = backgroundLook({ variant, colors, size, opacity, fade, grain, animated, paused, scrim, speed, angle });

  return (
    <div {...rest} {...slot('root', look.root)}>
      <div aria-hidden="true" {...slot('layer', look.layer.className, look.layer.style as CSSProperties)}>
        <div {...slot('paint', look.paint.className, look.paint.style as CSSProperties)} />
      </div>
      {look.grain && <div aria-hidden="true" {...slot('grain', look.grain.className, look.grain.style as CSSProperties)} />}
      {look.scrim && <div aria-hidden="true" {...slot('scrim', look.scrim.className, look.scrim.style as CSSProperties)} />}
      {children}
    </div>
  );
}
