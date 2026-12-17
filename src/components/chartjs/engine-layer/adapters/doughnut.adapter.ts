import { compactObject } from '@wci-tech/core-ui-premium';

import { toNumberSeriesData } from '@/common/utils/adaptersHelper.utils';
import type {
  DoughnutChartColors,
  DoughnutChartEffect,
  DoughnutChartOptions,
  DoughnutChartProps,
} from '@/components/chartjs/components/doughnut-chart/DoughnutChart.types';
import type { ChartColors, EngineRendererProps } from '@/engines/engine.types';

const CHARTJS_DOUGHNUT_EFFECTS: readonly DoughnutChartEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

const resolveEffect = (effect: EngineRendererProps['effect']): DoughnutChartEffect =>
  CHARTJS_DOUGHNUT_EFFECTS.includes(effect as DoughnutChartEffect)
    ? (effect as DoughnutChartEffect)
    : 'none';

const resolveColors = (colors: ChartColors | undefined): DoughnutChartColors | undefined =>
  colors
    ? compactObject({
        series: colors.series ? Array.from(colors.series) : undefined,
        legendText: colors.axisText,
        tooltipBackground: colors.tooltipBackground,
        tooltipText: colors.tooltipText,
        tooltipBorder: colors.tooltipBorder,
      })
    : undefined;

export const adaptChartJSDoughnutProps = ({
  data,
  colors,
  options,
  effect,
  showDownload,
  downloadPlacement,
  customStyles,
  className,
  testId,
}: EngineRendererProps): DoughnutChartProps =>
  compactObject({
    labels: data.labels.map(String),
    data: data.series[0] ? toNumberSeriesData(data.series[0].data) : [],
    series: data.series.map((item) =>
      compactObject({
        label: item.label,
        data: toNumberSeriesData(item.data),
        color: item.color,
      }),
    ),
    colors: resolveColors(colors),
    options: options as DoughnutChartOptions | undefined,
    effect: resolveEffect(effect),
    showDownload,
    downloadPlacement,
    rendererCustomStyles: customStyles,
    className,
    testId,
  });
