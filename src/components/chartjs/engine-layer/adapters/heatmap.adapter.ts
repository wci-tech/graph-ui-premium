import { compactObject } from '@wci-tech/core-ui-premium';

import { toHeatmapSeriesData } from '@/common/utils/adaptersHelper.utils';
import type {
  HeatmapChartColors,
  HeatmapChartEffect,
  HeatmapChartOptions,
  HeatmapChartProps,
  HeatmapPoint,
} from '@/components/chartjs/components/heatmap-chart/HeatmapChart.types';
import type { ChartColors, EngineRendererProps } from '@/engines/engine.types';

const CHARTJS_HEATMAP_EFFECTS: readonly HeatmapChartEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

const resolveEffect = (effect: EngineRendererProps['effect']): HeatmapChartEffect =>
  CHARTJS_HEATMAP_EFFECTS.includes(effect as HeatmapChartEffect)
    ? (effect as HeatmapChartEffect)
    : 'none';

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

const resolveHeatmapData = (data: EngineRendererProps['data']): HeatmapPoint[] =>
  data.series.flatMap((seriesItem) =>
    toHeatmapSeriesData(seriesItem.data)
      .filter((point) => Number.isFinite(point.v))
      .map((point) =>
        compactObject({
          x: point.x,
          y: point.y,
          v: point.v,
          color:
            ('color' in point && typeof point.color === 'string' ? point.color : undefined) ??
            seriesItem.color,
        }),
      ),
  );

export const adaptChartJSHeatmapProps = ({
  data,
  colors,
  options,
  effect,
  showDownload,
  downloadPlacement,
  customStyles,
  className,
  testId,
}: EngineRendererProps): HeatmapChartProps => {
  const heatmapData = resolveHeatmapData(data);
  const xLabels = Array.from(
    new Set(data.labels.length ? data.labels.map(String) : heatmapData.map((point) => point.x)),
  );
  const points = heatmapData.filter((point) => xLabels.includes(point.x));
  const yLabels = Array.from(new Set(points.map((point) => point.y)));

  return compactObject({
    xLabels,
    yLabels,
    data: points,
    label: data.series[0]?.label,
    colors: resolveColors(colors),
    options: options as HeatmapChartOptions | undefined,
    effect: resolveEffect(effect),
    showDownload,
    downloadPlacement,
    rendererCustomStyles: customStyles,
    className,
    testId,
  });
};
