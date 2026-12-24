import { compactObject } from '@wci-tech/core-ui-premium';

import { toScatterPointSeriesData } from '@/common/utils/adaptersHelper.utils';
import type { EChartsEffect } from '@/components/echarts/common-effects';
import type {
  ScatterChartColors,
  ScatterChartData,
  ScatterChartOptions,
  ScatterChartPoint,
  ScatterChartProps,
  ScatterChartSeries,
} from '@/components/echarts/components/scatter-chart/ScatterChart.types';
import type { ChartEffect, EngineRendererProps } from '@/engines/engine.types';

/**
 * Animation effects supported by the ECharts Scatter Chart.
 */
const SCATTER_CHART_EFFECTS = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
] as const satisfies readonly EChartsEffect[];

/**
 * Checks whether the shared chart effect is supported by Scatter Chart.
 *
 * @param effect - Shared chart effect.
 * @returns Whether the effect is supported by Scatter Chart.
 */
const isScatterChartEffect = (effect: ChartEffect | undefined): effect is EChartsEffect =>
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
const resolveEffect = (effect: ChartEffect | undefined): EChartsEffect | undefined =>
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
 * Resolves normalized engine series into ECharts Scatter Chart series.
 *
 * Shared x/y point objects are converted into mutable ECharts [x, y]
 * tuples while preserving supported series-level styling overrides,
 * including color, point color, point radius, and border width.
 *
 * Undefined optional properties are omitted to preserve native defaults.
 *
 * @param data - Normalized engine chart data.
 * @returns Scatter Chart series.
 */
const resolveSeries = (data: EngineRendererProps['data']): ScatterChartSeries[] =>
  data.series.map((series) =>
    compactObject({
      label: series.label,
      data: toScatterPointSeriesData(series.data).map<ScatterChartPoint>(({ x, y }) => [x, y]),
      color: series.color,
      pointColor: series.pointColor,
      pointRadius: series.pointRadius,
      borderWidth: series.borderWidth,
    }),
  );

/**
 * Resolves normalized engine data into Scatter Chart data.
 *
 * Wraps the resolved tuple-based series in the data structure
 * expected by the native ECharts Scatter Chart.
 *
 * @param data - Normalized engine chart data.
 * @returns Scatter Chart data.
 */
const resolveData = (data: EngineRendererProps['data']): ScatterChartData => ({
  series: resolveSeries(data),
});

/**
 * Adapts normalized engine props to the ECharts Scatter Chart API.
 *
 * Each normalized x/y series is converted into an ECharts tuple-based
 * Scatter Chart series.
 *
 * Resolves shared colors and supported animation effects while
 * preserving native chart options, download configuration,
 * renderer custom styles, class names, and test identifiers.
 *
 * Undefined optional properties are omitted to preserve native chart
 * defaults and compatibility with exact optional property types.
 *
 * @param props - Normalized engine renderer props.
 * @returns Props accepted by the ECharts Scatter Chart.
 */
export const adaptEChartsScatterProps = (props: EngineRendererProps): ScatterChartProps => {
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
