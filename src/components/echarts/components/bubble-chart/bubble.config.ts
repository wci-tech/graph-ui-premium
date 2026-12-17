import { isString } from '@wci-tech/core-ui-premium';
import type { EChartsOption, ScatterSeriesOption } from 'echarts';
import type { CallbackDataParams } from 'echarts/types/dist/shared';

import type {
  BubblePoint,
  EChartsDefinition,
  EChartsSeriesDefinition,
} from '@/components/echarts/ECharts.types';

import { BUBBLE_CHART_CONFIG } from './base/BaseBubbleChart.constants';
import {
  getBubbleDiameter,
  getBubbleFillColor,
  resolveBubbleSizeMultiplier,
} from './base/BaseBubbleChart.utils';
import type { BubbleChartResolvedColors } from './BubbleChart.types';

const isBubbleDataPoint = (value: unknown): value is BubblePoint =>
  Array.isArray(value) &&
  value.length >= 3 &&
  typeof value[0] === 'number' &&
  typeof value[1] === 'number' &&
  typeof value[2] === 'number';

const getSeriesColor = (
  item: EChartsSeriesDefinition,
  index: number,
  colors: BubbleChartResolvedColors,
): string | undefined =>
  isString(item.color) ? item.color : colors.series[index % colors.series.length];

const getSizeMultiplier = (definition: EChartsDefinition): number =>
  resolveBubbleSizeMultiplier(definition['sizeMultiplier']);

const getBubbleSeriesData = (item: EChartsSeriesDefinition): BubblePoint[] =>
  item.data.filter(isBubbleDataPoint);

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const createBubbleSeries = ({
  item,
  index,
  color,
  sizeMultiplier,
}: {
  readonly item: EChartsSeriesDefinition;
  readonly index: number;
  readonly color: string;
  readonly sizeMultiplier: number;
}): ScatterSeriesOption => ({
  id: `bubble-series-${index}`,
  ...((item.label ?? item.name)
    ? {
        name: item.label ?? item.name,
      }
    : {}),
  type: 'scatter',
  clip: false,
  data: getBubbleSeriesData(item),
  symbolSize: (value: unknown) =>
    isBubbleDataPoint(value)
      ? getBubbleDiameter(value[2], sizeMultiplier)
      : BUBBLE_CHART_CONFIG.defaultSymbolSize,
  animation: true,
  animationDuration: BUBBLE_CHART_CONFIG.animationDuration,
  animationDurationUpdate: BUBBLE_CHART_CONFIG.animationDuration,
  animationEasing: 'cubicOut',
  animationEasingUpdate: 'cubicOut',
  emphasis: {
    scale: true,
  },
  itemStyle: {
    color: getBubbleFillColor(color, BUBBLE_CHART_CONFIG.backgroundOpacity),
    borderColor: isString(item['borderColor']) ? item['borderColor'] : color,
    borderWidth:
      typeof item['borderWidth'] === 'number'
        ? item['borderWidth']
        : BUBBLE_CHART_CONFIG.borderWidth,
    opacity: 1,
  },
});

export const getBubbleConfig = (definition: EChartsDefinition): EChartsOption => {
  const colors = definition['bubbleChartColors'] as BubbleChartResolvedColors | undefined;

  if (!colors || colors.series.length === 0) {
    return {};
  }

  const sizeMultiplier = getSizeMultiplier(definition);

  const series = (definition.series ?? []).reduce<ScatterSeriesOption[]>((result, item, index) => {
    const color = getSeriesColor(item, index, colors);

    if (!color) {
      return result;
    }

    result.push(
      createBubbleSeries({
        item,
        index,
        color,
        sizeMultiplier,
      }),
    );

    return result;
  }, []);

  return {
    animation: true,
    animationThreshold: 10000,
    animationDuration: BUBBLE_CHART_CONFIG.animationDuration,
    animationDurationUpdate: BUBBLE_CHART_CONFIG.animationDuration,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicOut',
    tooltip: {
      trigger: 'item',
      backgroundColor: colors.tooltipBackground,
      borderColor: colors.tooltipBorder,
      borderWidth: 1,
      confine: true,
      textStyle: {
        color: colors.tooltipText,
      },
      axisPointer: {
        show: false,
      },
      formatter: (params: CallbackDataParams | CallbackDataParams[]) => {
        const items = Array.isArray(params) ? params : [params];

        return items
          .map((param) => {
            const name = escapeHtml(param.seriesName ?? '');
            const data = param.data;

            if (!isBubbleDataPoint(data)) {
              return name;
            }

            return [`<b>${name}</b>`, `X: ${data[0]}`, `Y: ${data[1]}`, `Value: ${data[2]}`].join(
              '<br/>',
            );
          })
          .join('<br/>');
      },
    },
    legend: {
      show: true,
      icon: 'circle',
      ...BUBBLE_CHART_CONFIG.legend,
      textStyle: {
        color: colors.axisText,
      },
    },
    grid: {
      left: BUBBLE_CHART_CONFIG.grid.left,
      right: BUBBLE_CHART_CONFIG.grid.right,
      bottom: BUBBLE_CHART_CONFIG.grid.bottom,
      top: BUBBLE_CHART_CONFIG.grid.top,
      containLabel: true,
    },
    xAxis: {
      type: 'value',
      scale: true,
      boundaryGap: ['8%', '8%'],
      axisLabel: {
        color: colors.axisText,
      },
      axisLine: {
        show: true,
        lineStyle: {
          color: colors.axisLine,
        },
      },
      axisTick: {
        show: true,
        lineStyle: {
          color: colors.axisLine,
        },
      },
      splitLine: {
        show: true,
        lineStyle: {
          type: 'dashed',
          color: colors.grid,
        },
      },
    },
    yAxis: {
      type: 'value',
      scale: true,
      boundaryGap: ['8%', '8%'],
      axisLabel: {
        color: colors.axisText,
      },
      axisLine: {
        show: true,
        lineStyle: {
          color: colors.axisLine,
        },
      },
      axisTick: {
        show: true,
        lineStyle: {
          color: colors.axisLine,
        },
      },
      splitLine: {
        show: true,
        lineStyle: {
          type: 'dashed',
          color: colors.grid,
        },
      },
    },
    series,
  };
};
