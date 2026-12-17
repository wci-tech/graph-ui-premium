import { compactObject } from '@wci-tech/core-ui-premium';

import { toNumberSeriesData } from '@/common/utils/adaptersHelper.utils';
import type {
  DoughnutChartColors,
  DoughnutChartEffect,
  DoughnutChartOptions,
  DoughnutChartProps,
} from '@/components/echarts/components/doughnut-chart/DoughnutChart.types';
import type { ChartColors, EngineRendererProps } from '@/engines/engine.types';

const ECHARTS_DOUGHNUT_EFFECTS: readonly DoughnutChartEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

const resolveEffect = (effect: EngineRendererProps['effect']): DoughnutChartEffect =>
  ECHARTS_DOUGHNUT_EFFECTS.includes(effect as DoughnutChartEffect)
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

export const adaptEChartsDoughnutProps = ({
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
    data: {
      labels: data.labels.map(String),
      series: data.series.map((item) =>
        compactObject({
          label: item.label,
          data: toNumberSeriesData(item.data),
          color: item.color,
        }),
      ),
    },
    colors: resolveColors(colors),
    options: options as DoughnutChartOptions | undefined,
    effect: resolveEffect(effect),
    showDownload,
    downloadPlacement,
    rendererCustomStyles: customStyles,
    className,
    testId,
  });
