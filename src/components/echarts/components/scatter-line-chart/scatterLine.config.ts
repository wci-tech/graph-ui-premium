import { isString } from '@wci-tech/core-ui-premium';
import type { EChartsOption, LineSeriesOption } from 'echarts';
import type { TopLevelFormatterParams } from 'echarts/types/dist/shared';

import { getEChartsAlphaColor } from '@/components/echarts/utils/EChartsPointHalo.utils';

import { SCATTER_LINE_CHART_CONFIG } from './base/BaseScatterLineChart.constants';
import type {
  ScatterLineChartDefinition,
  ScatterLineChartResolvedSeries,
} from './base/BaseScatterLineChart.utils';

type ScatterLineTooltipValue = [number, number] | [string, string];

const isScatterLineTooltipValue = (value: unknown): value is ScatterLineTooltipValue =>
  Array.isArray(value) && value.length >= 2;

const createScatterLineSeries = ({
  item,
  index,
  appearance,
}: {
  readonly item: ScatterLineChartResolvedSeries;
  readonly index: number;
  readonly appearance: ScatterLineChartDefinition['appearance'];
}): LineSeriesOption => {
  const pointRadius = item.pointRadius;
  const lineWidth = item.borderWidth;

  return {
    id: `scatter-line-series-${index}`,
    name: item.label,
    type: 'line',
    data: item.data.map(([x, y]) => [x, y]),
    smooth:
      appearance === 'basic'
        ? SCATTER_LINE_CHART_CONFIG.basicSmoothness
        : SCATTER_LINE_CHART_CONFIG.smoothSmoothness,
    showSymbol: pointRadius > 0,
    showAllSymbol: true,
    symbol: pointRadius > 0 ? 'circle' : 'none',
    symbolSize: pointRadius * 2,
    lineStyle: {
      width: lineWidth,
      color: item.color,
    },
    itemStyle: {
      color: item.pointColor,
      borderColor: item.pointColor,
      borderWidth: 0,
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
    },
    emphasis: {
      focus: 'none',
      scale:
        pointRadius > 0 && item.pointHoverRadius > pointRadius
          ? item.pointHoverRadius / pointRadius
          : false,
      itemStyle: {
        color: item.pointColor,
        borderColor: getEChartsAlphaColor(item.pointColor, SCATTER_LINE_CHART_CONFIG.haloOpacity),
        borderWidth: SCATTER_LINE_CHART_CONFIG.haloRadius,
        borderType: 'solid',
        shadowBlur: 0,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
      },
      lineStyle: {
        color: item.color,
        width: lineWidth,
      },
    },
    blur: {
      lineStyle: {
        opacity: 1,
      },
      itemStyle: {
        opacity: 1,
        borderWidth: 0,
        shadowBlur: 0,
      },
    },
    select: {
      disabled: true,
    },
  };
};

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (character) => HTML_ENTITIES[character] ?? character);

const formatTooltip = (params: TopLevelFormatterParams): string => {
  const items = Array.isArray(params) ? params : [params];

  return items
    .map((item) => {
      const value = isScatterLineTooltipValue(item.value) ? item.value : [];
      const seriesName = isString(item.seriesName) ? item.seriesName : 'Data';

      return `${escapeHtml(seriesName)}: (${escapeHtml(String(value[0] ?? '-'))}, ${escapeHtml(String(value[1] ?? '-'))})`;
    })
    .join('<br/>');
};

export const getScatterLineConfig = (definition: ScatterLineChartDefinition): EChartsOption => {
  const { series, appearance, scatterLineChartColors: colors } = definition;

  return {
    ...(definition.chartBackground !== undefined
      ? { backgroundColor: definition.chartBackground }
      : {}),
    animation: true,
    animationThreshold: 10000,
    animationDuration: SCATTER_LINE_CHART_CONFIG.animationDuration,
    animationDurationUpdate: SCATTER_LINE_CHART_CONFIG.animationDuration,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicOut',
    tooltip: {
      trigger: 'item',
      confine: true,
      backgroundColor: colors.tooltipBackground,
      borderColor: colors.tooltipBorder,
      borderWidth: 1,
      textStyle: {
        color: colors.tooltipText,
      },
      axisPointer: {
        show: false,
        type: 'none',
        lineStyle: { color: colors.axisText, width: 1, type: 'dashed' },
        crossStyle: { color: colors.axisText, width: 1, type: 'dashed' },
      },
      formatter: formatTooltip,
    },
    legend: {
      show: true,
      bottom: SCATTER_LINE_CHART_CONFIG.legend.bottom,
      left: 'center',
      itemWidth: SCATTER_LINE_CHART_CONFIG.legend.itemWidth,
      itemHeight: SCATTER_LINE_CHART_CONFIG.legend.itemHeight,
      itemGap: SCATTER_LINE_CHART_CONFIG.legend.itemGap,
      icon: 'circle',
      textStyle: {
        color: colors.axisText,
      },
    },
    grid: {
      left: SCATTER_LINE_CHART_CONFIG.grid.left,
      right: SCATTER_LINE_CHART_CONFIG.grid.right,
      top: SCATTER_LINE_CHART_CONFIG.grid.top,
      bottom: SCATTER_LINE_CHART_CONFIG.grid.bottom,
      containLabel: true,
    },
    xAxis: {
      type: 'value',
      position: 'bottom',
      scale: true,
      axisLabel: {
        show: true,
        color: colors.axisText,
        margin: 10,
        hideOverlap: false,
      },
      axisLine: {
        show: true,
        onZero: false,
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
          type: 'solid',
          color: colors.grid,
        },
      },
    },
    yAxis: {
      type: 'value',
      scale: false,
      axisLabel: {
        show: true,
        color: colors.axisText,
        margin: 12,
      },
      axisLine: {
        show: true,
        onZero: false,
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
          type: 'solid',
          color: colors.grid,
        },
      },
    },
    series: series.map((item, index) =>
      createScatterLineSeries({
        item,
        index,
        appearance,
      }),
    ),
  };
};
