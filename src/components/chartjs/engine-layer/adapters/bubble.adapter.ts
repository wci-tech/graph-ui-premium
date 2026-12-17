import { compactObject } from '@wci-tech/core-ui-premium';

import {
  getBubbleDiameter,
  resolveBubbleSizeMultiplier,
  toBubbleValues,
} from '@/components/chartjs/components/bubble-chart/base/BaseBubbleChart.utils';
import type {
  BubbleChartDataset,
  BubbleChartEffect,
  BubbleChartProps,
} from '@/components/chartjs/components/bubble-chart/BubbleChart.types';
import type { EngineRendererProps } from '@/engines/engine.types';

const CHARTJS_BUBBLE_EFFECTS: BubbleChartEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

const resolveEffect = (effect: EngineRendererProps['effect']): BubbleChartEffect =>
  CHARTJS_BUBBLE_EFFECTS.includes(effect as BubbleChartEffect)
    ? (effect as BubbleChartEffect)
    : 'none';

const toBubbleChartData = (
  series: EngineRendererProps['data']['series'],
  multiplier: number,
): BubbleChartDataset[] =>
  series.map((item) =>
    compactObject({
      label: item.label,
      data: toBubbleValues(item.data).map(([x, y, value]) => ({
        x,
        y,
        r: getBubbleDiameter(value, multiplier) / 2,
        value,
      })),
      color: item.color,
      borderWidth: item.borderWidth,
    }),
  );

export const adaptChartJSBubbleProps = ({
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
    data: toBubbleChartData(data.series, resolveBubbleSizeMultiplier(options?.['sizeMultiplier'])),
    colors,
    options,
    effect: resolveEffect(effect),
    showDownload,
    downloadPlacement,
    rendererCustomStyles: customStyles,
    className,
    testId,
  });
