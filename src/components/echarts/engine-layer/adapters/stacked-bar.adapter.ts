import { compactObject } from '@wci-tech/core-ui-premium';

import { toNumberSeriesData } from '@/common/utils/adaptersHelper.utils';
import type { EChartsEffect } from '@/components/echarts/common-effects';
import type {
  StackedBarChartColors,
  StackedBarChartOptions,
  StackedBarChartProps,
  StackedBarChartSeries,
} from '@/components/echarts/components/stacked-bar-chart/StackedBarChart.types';
import type { ChartEffect, EngineRendererProps } from '@/engines/engine.types';

/**
 * Animation effects supported by the ECharts Stacked Bar Chart.
 */
const STACKED_BAR_CHART_EFFECTS = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
] as const satisfies readonly EChartsEffect[];

/**
 * Checks whether a shared chart effect is supported by Stacked Bar Chart.
 *
 * @param effect - Shared chart effect.
 * @returns Whether the effect is supported.
 */
const isStackedBarChartEffect = (effect: ChartEffect | undefined): effect is EChartsEffect =>
  effect !== undefined && (STACKED_BAR_CHART_EFFECTS as readonly ChartEffect[]).includes(effect);

/**
 * Resolves a shared effect, omitting unsupported effects so the native chart
 * uses its default "none" effect.
 *
 * @param effect - Shared chart effect.
 * @returns Supported native effect or undefined.
 */
const resolveEffect = (effect: ChartEffect | undefined): EChartsEffect | undefined =>
  isStackedBarChartEffect(effect) ? effect : undefined;

/**
 * Resolves normalized engine colors into Stacked Bar Chart colors.
 *
 * Copies series colors into a mutable array and omits undefined overrides.
 *
 * @param colors - Shared chart colors.
 * @returns Native color configuration or undefined.
 */
const resolveColors = (
  colors: EngineRendererProps['colors'],
): StackedBarChartColors | undefined => {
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
 * Resolves normalized numeric series into ECharts stacked-bar data.
 *
 * Preserves labels, dataset colors and the existing terminal-series radius.
 * The native engine performs stacking; values are not accumulated here.
 *
 * @param data - Normalized engine chart data.
 * @returns Native stacked-bar series.
 */
const resolveData = (data: EngineRendererProps['data']): StackedBarChartSeries[] =>
  data.series.map((series) => ({
    label: series.label,
    data: toNumberSeriesData(series.data),
    ...(series.color !== undefined ? { color: series.color } : {}),
    ...('borderRadius' in series && typeof series.borderRadius === 'number'
      ? { borderRadius: series.borderRadius }
      : {}),
  }));

/**
 * Adapts shared engine renderer props to the ECharts Stacked Bar Chart API.
 *
 * Preserves numeric data, supported animation effects, options, download
 * configuration, custom renderer styles, class names and test identifiers.
 *
 * @param props - Normalized engine renderer props.
 * @returns Props accepted by the ECharts Stacked Bar Chart.
 */
export const adaptEChartsStackedBarProps = (props: EngineRendererProps): StackedBarChartProps => {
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
    data: {
      labels: Array.from(data.labels),
      series: resolveData(data),
    },
    colors: resolveColors(colors),
    effect: resolveEffect(effect),
    options: options as StackedBarChartOptions | undefined,
    showDownload,
    downloadPlacement,
    rendererCustomStyles: customStyles,
    className,
    testId,
  });
};
