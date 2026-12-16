import { compactObject } from '@wci-tech/core-ui-premium';

import { toNumberSeriesData } from '@/common/utils/adaptersHelper.utils';
import type {
  BarLineChartDataset,
  BarLineChartEffect,
  BarLineChartProps,
} from '@/components/chartjs/components/bar-line-chart/BarLineChart.types';
import type { EngineRendererProps } from '@/engines/engine.types';

const CHARTJS_BAR_LINE_EFFECTS: BarLineChartEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

const resolveEffect = (effect: EngineRendererProps['effect']): BarLineChartEffect =>
  CHARTJS_BAR_LINE_EFFECTS.includes(effect as BarLineChartEffect)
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

const toBarLineChartData = (series: EngineRendererProps['data']['series']): BarLineChartDataset[] =>
  series.map(
    (seriesItem, index): BarLineChartDataset =>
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

export const adaptChartJSBarLineProps = ({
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
    labels: Array.from(data.labels),
    data: toBarLineChartData(data.series),
    colors,
    options: options ? chartOptions : undefined,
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
