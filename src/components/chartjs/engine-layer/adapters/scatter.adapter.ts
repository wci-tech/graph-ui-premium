import { compactObject } from '@wci-tech/core-ui-premium';

import { toScatterPointSeriesData } from '@/common/utils/adaptersHelper.utils';
import type { ChartJSEffect } from '@/components/chartjs/common-effects';
import type {
  ScatterChartColors,
  ScatterChartDataset,
  ScatterChartOptions,
  ScatterChartProps,
} from '@/components/chartjs/components/scatter-chart/ScatterChart.types';
import type { ChartEffect, EngineRendererProps } from '@/engines/engine.types';

/**
 * Animation effects supported by the Chart.js Scatter Chart.
 */
const SCATTER_CHART_EFFECTS = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
] as const satisfies readonly ChartJSEffect[];

/**
 * Checks whether the shared chart effect is supported by Scatter Chart.
 *
 * @param effect - Shared chart effect.
 * @returns Whether the effect is supported by Scatter Chart.
 */
const isScatterChartEffect = (effect: ChartEffect | undefined): effect is ChartJSEffect =>
  effect !== undefined && (SCATTER_CHART_EFFECTS as readonly ChartEffect[]).includes(effect);

/**
 * Resolves a shared chart effect into a Scatter Chart-supported effect.
 *
 * Unsupported chart-specific effects are omitted so Scatter Chart can
 * fall back to its default "none" effect.
 *
 * @param effect - Shared chart effect.
 * @returns Supported Scatter Chart effect or undefined.
 */
const resolveEffect = (effect: ChartEffect | undefined): ChartJSEffect | undefined =>
  isScatterChartEffect(effect) ? effect : undefined;

/**
 * Resolves normalized engine colors into Scatter Chart-specific colors.
 *
 * Converts shared series colors into a mutable array and omits
 * undefined color overrides to preserve native chart defaults.
 *
 * @param colors - Shared chart colors.
 * @returns Scatter Chart color configuration or undefined.
 */
const resolveColors = (colors: EngineRendererProps['colors']): ScatterChartColors | undefined => {
  if (!colors) return undefined;

  return compactObject({
    series: colors.series ? Array.from(colors.series) : undefined,
    axisText: colors.axisText,
    axisLine: colors.axisLine,
    grid: colors.grid,
    tooltipBackground: colors.tooltipBackground,
    tooltipText: colors.tooltipText,
    tooltipBorder: colors.tooltipBorder,
  });
};

/**
 * Resolves normalized engine series into Chart.js Scatter Chart datasets.
 *
 * Shared series data is converted into x/y coordinate points while
 * preserving supported dataset-level styling overrides, including
 * color, point color, point radius, and border width.
 *
 * Undefined optional properties are omitted to preserve native defaults.
 *
 * @param data - Normalized engine chart data.
 * @returns Scatter Chart datasets.
 */
const resolveData = (data: EngineRendererProps['data']): ScatterChartDataset[] =>
  data.series.map((series) =>
    compactObject({
      label: series.label,
      data: toScatterPointSeriesData(series.data),
      color: series.color,
      pointColor: series.pointColor,
      pointRadius: series.pointRadius,
      borderWidth: series.borderWidth,
    }),
  );

/**
 * Adapts normalized engine props to the Chart.js Scatter Chart API.
 *
 * Each normalized x/y series is converted into a Scatter Chart dataset.
 *
 * Resolves shared colors and supported animation effects while
 * preserving native chart options, download configuration,
 * renderer custom styles, class names, and test identifiers.
 *
 * Undefined optional properties are omitted to preserve native chart
 * defaults and compatibility with exact optional property types.
 *
 * @param props - Normalized engine renderer props.
 * @returns Props accepted by the Chart.js Scatter Chart.
 */
export const adaptChartJSScatterProps = (props: EngineRendererProps): ScatterChartProps => {
  const {
    data,
    colors,
    effect,
    options,
    showDownload,
    downloadPlacement,
    customStyles,
    className,
    testId,
  } = props;

  return compactObject({
    data: resolveData(data),
    colors: resolveColors(colors),
    effect: resolveEffect(effect),
    options: options as ScatterChartOptions | undefined,
    showDownload,
    downloadPlacement,
    rendererCustomStyles: customStyles,
    className,
    testId,
  });
};
