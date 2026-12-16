import { compactObject } from '@wci-tech/core-ui-premium';

import { toNumberSeriesData } from '@/common/utils/adaptersHelper.utils';
import type {
  BarLineChartColors,
  BarLineChartEffect,
  BarLineChartOptions,
  BarLineChartProps,
  BarLineChartSeries,
} from '@/components/echarts/components/bar-line-chart/BarLineChart.types';
import type { EngineRendererProps } from '@/engines/engine.types';

const ECHARTS_BAR_LINE_EFFECTS: BarLineChartEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

const resolveEffect = (effect: EngineRendererProps['effect']): BarLineChartEffect =>
  ECHARTS_BAR_LINE_EFFECTS.includes(effect as BarLineChartEffect)
    ? (effect as BarLineChartEffect)
    : 'none';

const resolveAppearance = (
  appearance: EngineRendererProps['appearance'],
): BarLineChartProps['appearance'] =>
  appearance === 'solid'
    ? 'smooth'
    : appearance === 'basic' || appearance === 'smooth'
      ? appearance
      : undefined;

const toBarLineChartData = (series: EngineRendererProps['data']['series']): BarLineChartSeries[] =>
  series.map(
    (seriesItem, index): BarLineChartSeries =>
      compactObject({
        type: index === 0 ? ('bar' as const) : ('line' as const),
        label: seriesItem.label,
        data: toNumberSeriesData(seriesItem.data),
        color: seriesItem.color,
        pointRadius: seriesItem.pointRadius,
        borderWidth: seriesItem.borderWidth,
        borderRadius: seriesItem.borderRadius,
      }),
  );

export const adaptEChartsBarLineProps = ({
  data,
  colors,
  options,
  appearance,
  effect,
  showDownload,
  downloadPlacement,
  customStyles,
  className,
  testId,
}: EngineRendererProps): BarLineChartProps => {
  const { showTrendPoints, ...chartOptions } = options ?? {};

  return compactObject({
    data: {
      labels: Array.from(data.labels),
      series: toBarLineChartData(data.series),
    },
    colors: colors as BarLineChartColors | undefined,
    options: options ? (chartOptions as BarLineChartOptions) : undefined,
    appearance: resolveAppearance(appearance),
    effect: resolveEffect(effect),
    showTrendPoints: typeof showTrendPoints === 'boolean' ? showTrendPoints : undefined,
    showDownload,
    downloadPlacement,
    rendererCustomStyles: customStyles,
    className,
    testId,
  });
};
