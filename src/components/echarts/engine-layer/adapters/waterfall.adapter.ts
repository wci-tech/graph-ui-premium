import { compactObject } from '@wci-tech/core-ui-premium';

import { toNumberSeriesData } from '@/common/utils/adaptersHelper.utils';
import type { EChartsEffect } from '@/components/echarts/common-effects';
import type {
  WaterfallChartColors,
  WaterfallChartOptions,
  WaterfallChartProps,
} from '@/components/echarts/components/waterfall-chart/WaterfallChart.types';
import type { ChartEffect, EngineRendererProps } from '@/engines/engine.types';

const WATERFALL_CHART_EFFECTS = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
] as const satisfies readonly EChartsEffect[];

/**
 * Checks whether the shared effect is supported by Waterfall Chart.
 *
 * @param effect - Shared chart effect.
 * @returns Whether the effect is supported.
 */
const isWaterfallChartEffect = (effect: ChartEffect | undefined): effect is EChartsEffect =>
  effect !== undefined && (WATERFALL_CHART_EFFECTS as readonly ChartEffect[]).includes(effect);

/**
 * Resolves supported effects and omits unsupported effects so the native
 * renderer can fall back to its default "none" effect.
 *
 * @param effect - Shared chart effect.
 * @returns Supported Waterfall Chart effect or undefined.
 */
const resolveEffect = (effect: ChartEffect | undefined): EChartsEffect | undefined =>
  isWaterfallChartEffect(effect) ? effect : undefined;

/**
 * Resolves normalized colors into Waterfall Chart-specific colors.
 *
 * @param colors - Shared chart colors.
 * @returns Waterfall Chart color configuration or undefined.
 */
const resolveColors = (colors: EngineRendererProps['colors']): WaterfallChartColors | undefined => {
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
 * Resolves the first normalized numeric series and its categorical labels.
 *
 * @param data - Shared chart data.
 * @returns ECharts Waterfall Chart data.
 */
const resolveData = (data: EngineRendererProps['data']): WaterfallChartProps['data'] => {
  const series = data.series[0];

  return {
    labels: Array.from(data.labels),
    data: series ? toNumberSeriesData(series.data) : [],
  };
};

/**
 * Adapts normalized engine props to the ECharts Waterfall Chart.
 *
 * Waterfall uses the first numeric series as signed changes and absolute
 * totals, with total positions specified through options.totalIndices.
 *
 * @param props - Normalized engine renderer props.
 * @returns Native Waterfall Chart props.
 */
export const adaptEChartsWaterfallProps = (props: EngineRendererProps): WaterfallChartProps => {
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

  return {
    data: resolveData(data),
    ...compactObject({
      colors: resolveColors(colors),
      effect: resolveEffect(effect),
      options: options as WaterfallChartOptions | undefined,
      showDownload,
      downloadPlacement,
      rendererCustomStyles: customStyles,
      className,
      testId,
    }),
  };
};
