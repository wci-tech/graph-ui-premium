import { compactObject } from '@wci-tech/core-ui-premium';

import { toScatterPointSeriesData } from '@/common/utils/adaptersHelper.utils';
import type { EChartsEffect } from '@/components/echarts/common-effects';
import type {
  ScatterChartColors,
  ScatterChartData,
  ScatterChartOptions,
  ScatterChartProps,
  ScatterChartSeries,
} from '@/components/echarts/components/scatter-chart/ScatterChart.types';
import type { ChartEffect, EngineRendererProps } from '@/engines/engine.types';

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
 * Omit unsupported shared effects so the native Scatter Chart uses its default.
 */
const isScatterChartEffect = (effect: ChartEffect | undefined): effect is EChartsEffect =>
  effect !== undefined && (SCATTER_CHART_EFFECTS as readonly ChartEffect[]).includes(effect);

const resolveEffect = (effect: ChartEffect | undefined): EChartsEffect | undefined =>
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
const resolveSeries = (data: EngineRendererProps['data']): ScatterChartSeries[] =>
  data.series.map((series) =>
    compactObject({
      label: series.label,
      data: toScatterPointSeriesData(series.data).map(({ x, y }) => [x, y] as const),
      color: series.color,
      pointColor: series.pointColor,
      pointRadius: series.pointRadius,
      borderWidth: series.borderWidth,
    }),
  );

const resolveData = (data: EngineRendererProps['data']): ScatterChartData => ({
  series: resolveSeries(data),
});

/**
 * Adapt shared Chart props to the ECharts Scatter Chart.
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
