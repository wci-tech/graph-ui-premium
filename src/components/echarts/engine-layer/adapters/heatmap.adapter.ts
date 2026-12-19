import { compactObject } from '@wci-tech/core-ui-premium';

import { toHeatmapSeriesData } from '@/common/utils/adaptersHelper.utils';
import type {
  HeatmapChartColoredPoint,
  HeatmapChartColors,
  HeatmapChartData,
  HeatmapChartEffect,
  HeatmapChartOptions,
  HeatmapChartPoint,
  HeatmapChartProps,
  HeatmapChartSeries,
} from '@/components/echarts/components/heatmap-chart/HeatmapChart.types';
import type { ChartColors, EngineRendererProps } from '@/engines/engine.types';

const ECHARTS_HEATMAP_EFFECTS: readonly HeatmapChartEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

const resolveEffect = (effect: EngineRendererProps['effect']): HeatmapChartEffect =>
  ECHARTS_HEATMAP_EFFECTS.includes(effect as HeatmapChartEffect)
    ? (effect as HeatmapChartEffect)
    : 'none';

const resolveData = (data: EngineRendererProps['data']): HeatmapChartData => {
  const resolvedSeries = data.series.map((seriesItem) => ({
    ...seriesItem,
    points: toHeatmapSeriesData(seriesItem.data).filter((point) => Number.isFinite(point.v)),
  }));

  const heatmapPoints = resolvedSeries.flatMap((seriesItem) => seriesItem.points);
  const xLabels = Array.from(
    new Set(data.labels.length ? data.labels.map(String) : heatmapPoints.map((point) => point.x)),
  );
  const xLabelIndexes = new Map(xLabels.map((label, index) => [label, index]));
  const yLabels = Array.from(
    new Set(heatmapPoints.filter((point) => xLabelIndexes.has(point.x)).map((point) => point.y)),
  );
  const yLabelIndexes = new Map(yLabels.map((label, index) => [label, index]));

  const series: HeatmapChartSeries[] = resolvedSeries.map((seriesItem) =>
    compactObject({
      label: seriesItem.label,
      color: seriesItem.color,
      data: seriesItem.points.flatMap<HeatmapChartPoint | HeatmapChartColoredPoint>((point) => {
        const xIndex = xLabelIndexes.get(point.x);
        const yIndex = yLabelIndexes.get(point.y);

        if (xIndex === undefined || yIndex === undefined) return [];

        const value: HeatmapChartPoint = [xIndex, yIndex, point.v];

        return [
          'color' in point && typeof point.color === 'string'
            ? { value, color: point.color }
            : value,
        ];
      }),
    }),
  );

  return { xLabels, yLabels, series };
};

const resolveColors = (colors: ChartColors | undefined): HeatmapChartColors | undefined => {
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

export const adaptEChartsHeatmapProps = ({
  data,
  colors,
  options,
  effect,
  showDownload,
  downloadPlacement,
  customStyles,
  className,
  testId,
}: EngineRendererProps): HeatmapChartProps =>
  compactObject({
    data: resolveData(data),
    colors: resolveColors(colors),
    options: options as HeatmapChartOptions | undefined,
    effect: resolveEffect(effect),
    showDownload,
    downloadPlacement,
    rendererCustomStyles: customStyles,
    className,
    testId,
  });
