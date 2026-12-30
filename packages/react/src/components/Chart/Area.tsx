import Line from './Line.tsx';
import { useChartLocale } from './ChartFrame.tsx';
import { useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { LineProps } from './Line.tsx';
import type { ChartPartName } from './ChartFrame.tsx';

/** Parts of an Area chart (classNames / styles keys; data-slot="chart-<part>"). */
export type AreaPart = ChartPartName;

/** Every Line prop except area (always on). */
export interface AreaProps<T extends object = Record<string, unknown>> extends Omit<LineProps<T>, 'area'> {
  /** Stack the series; missing values count as 0. @default false */
  stack?: boolean;
  /** Fill opacity. @default 0.2 stacked / 0.12 otherwise */
  areaOpacity?: number;
}

/**
 * Area chart: a Line with the space below it filled.
 * With colorField, `stack` piles the series up so the top edge shows the total.
 *
 * Takes every Line prop (data, xField, yField, colorField, smooth, point, height, color, legend,
 * meta, yAxis, loading) plus:
 * @param {boolean} stack          stack the series; missing values count as 0
 * @param {number} areaOpacity     fill opacity, default 0.2 stacked / 0.12 otherwise
 * Defaults can come from <ConfigProvider components={{ Area: {...} }}> (a Line preset applies too).
 */
export default function Area<T extends object = Record<string, unknown>>(props: AreaProps<T>) {
  const locale = useChartLocale();
  const { 'aria-label': ariaLabel = locale.area, ...rest } = useComponentProps('Area', props);
  return <Line {...rest} area aria-label={ariaLabel} />;
}
