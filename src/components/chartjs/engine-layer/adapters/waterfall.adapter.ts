import { compactObject } from '@wci-tech/core-ui-premium';

import { toNumberSeriesData } from '@/common/utils/adaptersHelper.utils';
import type { ChartJSEffect } from '@/components/chartjs/common-effects';
import type {
  WaterfallChartColors,
  WaterfallChartOptions,
  WaterfallChartProps,
} from '@/components/chartjs/components/waterfall-chart/WaterfallChart.types';
import type { ChartEffect, EngineRendererProps } from '@/engines/engine.types';

const WATERFALL_CHART_EFFECTS = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
] as const satisfies readonly ChartJSEffect[];

/**
 * Checks whether the shared effect is supported by Waterfall Chart.
 *
 * @param effect - Shared chart effect.
 * @returns Whether the effect is supported.
 */
const isWaterfallChartEffect = (effect: ChartEffect | undefined): effect is ChartJSEffect =>
  effect !== undefined && (WATERFALL_CHART_EFFECTS as readonly ChartEffect[]).includes(effect);

/**
 * Resolves supported effects and omits unsupported effects so the native
 * renderer can fall back to its default "none" effect.
 *
 * @param effect - Shared chart effect.
 * @returns Supported Waterfall Chart effect or undefined.
 */
const resolveEffect = (effect: ChartEffect | undefined): ChartJSEffect | undefined =>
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
 * Resolves the first normalized numeric series into Waterfall Chart values.
 *
 * @param data - Shared chart data.
 * @returns Numeric totals and signed changes.
 */
const resolveData = (data: EngineRendererProps['data']): number[] => {
  const series = data.series[0];

  return series ? toNumberSeriesData(series.data) : [];
};

/**
 * Adapts normalized engine props to the ChartJS Waterfall Chart.
 *
 * Waterfall uses the first numeric series as signed changes and absolute
 * totals, with total positions specified through options.totalIndices.
 *
 * @param props - Normalized engine renderer props.
 * @returns Native Waterfall Chart props.
 */
export const adaptChartJSWaterfallProps = (props: EngineRendererProps): WaterfallChartProps => {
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
    labels: Array.from(data.labels),
    data: resolveData(data),
    colors: resolveColors(colors),
    effect: resolveEffect(effect),
    options: options as WaterfallChartOptions | undefined,
    showDownload,
    downloadPlacement,
    rendererCustomStyles: customStyles,
    className,
    testId,
  });
};
