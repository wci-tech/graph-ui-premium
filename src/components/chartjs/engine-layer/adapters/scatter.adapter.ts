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
 * Omit unsupported shared effects so the native Scatter Chart uses its default.
 */
const isScatterChartEffect = (effect: ChartEffect | undefined): effect is ChartJSEffect =>
  effect !== undefined && (SCATTER_CHART_EFFECTS as readonly ChartEffect[]).includes(effect);

const resolveEffect = (effect: ChartEffect | undefined): ChartJSEffect | undefined =>
  isScatterChartEffect(effect) ? effect : undefined;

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
 * Convert normalized x/y data and preserve supported series styling overrides.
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
 * Adapt shared Chart props to the Chart.js Scatter Chart.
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
