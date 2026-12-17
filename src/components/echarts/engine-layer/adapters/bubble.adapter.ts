import { compactObject } from '@wci-tech/core-ui-premium';

import { toBubbleValues } from '@/components/echarts/components/bubble-chart/base/BaseBubbleChart.utils';
import type {
  BubbleChartColors,
  BubbleChartEffect,
  BubbleChartOptions,
  BubbleChartProps,
  BubbleSeriesDefinition,
} from '@/components/echarts/components/bubble-chart/BubbleChart.types';
import type { EngineRendererProps } from '@/engines/engine.types';

const ECHARTS_BUBBLE_EFFECTS: BubbleChartEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

const resolveEffect = (effect: EngineRendererProps['effect']): BubbleChartEffect =>
  ECHARTS_BUBBLE_EFFECTS.includes(effect as BubbleChartEffect)
    ? (effect as BubbleChartEffect)
    : 'none';

const toBubbleChartData = (
  series: EngineRendererProps['data']['series'],
): BubbleSeriesDefinition[] =>
  series.map((item) =>
    compactObject({
      label: item.label,
      data: toBubbleValues(item.data),
      color: item.color,
      borderWidth: item.borderWidth,
    }),
  );

export const adaptEChartsBubbleProps = ({
  data,
  colors,
  options,
  effect,
  showDownload,
  downloadPlacement,
  customStyles,
  className,
  testId,
}: EngineRendererProps): BubbleChartProps =>
  compactObject({
    data: { series: toBubbleChartData(data.series) },
    colors: colors as BubbleChartColors | undefined,
    options: options as BubbleChartOptions | undefined,
    effect: resolveEffect(effect),
    showDownload,
    downloadPlacement,
    rendererCustomStyles: customStyles,
    className,
    testId,
  });
