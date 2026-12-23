import type { EChartsOption, ScatterSeriesOption } from 'echarts';
import type { TopLevelFormatterParams } from 'echarts/types/dist/shared';

import type { EChartsDefinition } from '@/components/echarts/ECharts.types';
import { getEChartsAlphaColor } from '@/components/echarts/utils/EChartsPointHalo.utils';

import { SCATTER_CHART_CONFIG } from './base/BaseScatterChart.constants';
import type {
  ScatterChartDefinition,
  ScatterChartResolvedSeries,
} from './base/BaseScatterChart.utils';

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (character) => HTML_ENTITIES[character] ?? character);

/**
 * Creates an ECharts Scatter series from a normalized Scatter Chart series.
 *
 * @param item - Normalized Scatter Chart series.
 * @param index - Series index.
 * @returns ECharts Scatter series configuration.
 */
const createScatterSeries = (
  item: ScatterChartResolvedSeries,
  index: number,
): ScatterSeriesOption => {
  const { pointRadius, pointHoverRadius, pointColor, borderWidth } = item;

  return {
    id: `scatter-series-${index}`,
    name: item.label,
    type: 'scatter',
    data: item.data.map(([x, y]) => [x, y]),
    symbol: pointRadius === 0 ? 'none' : 'circle',
    symbolSize: pointRadius * 2,
    itemStyle: {
      color: pointColor,
      opacity: 1,
      borderColor: item.color,
      borderWidth,
    },
    emphasis: {
      focus: 'none',
      scale: pointRadius > 0 ? pointHoverRadius / pointRadius : false,
      itemStyle: {
        color: pointColor,
        opacity: 1,
        borderColor: getEChartsAlphaColor(pointColor, SCATTER_CHART_CONFIG.haloOpacity),
        borderWidth: SCATTER_CHART_CONFIG.haloRadius,
        borderType: 'solid',
      },
    },
    blur: {
      itemStyle: {
        opacity: 1,
      },
    },
    select: {
      disabled: true,
    },
  };
};

/**
 * Formats Scatter Chart tooltip content.
 *
 * @param params - ECharts tooltip formatter parameters.
 * @returns Formatted tooltip content.
 */
const formatTooltip = (params: TopLevelFormatterParams): string => {
  const items = Array.isArray(params) ? params : [params];

  return items
    .map((item) => {
      const value = item.value;

      if (!Array.isArray(value) || value.length < 2) return '';

      const name = escapeHtml(item.seriesName ?? 'Data');
      const x = escapeHtml(String(value[0] ?? '-'));
      const y = escapeHtml(String(value[1] ?? '-'));

      return `${name}<br/>(${x}, ${y})`;
    })
    .filter(Boolean)
    .join('<br/>');
};

/**
 * Creates the ECharts-specific Scatter Chart configuration.
 *
 * @param genericDefinition - Normalized Scatter Chart definition.
 * @returns ECharts Scatter configuration.
 */
export const getScatterConfig = (genericDefinition: EChartsDefinition): EChartsOption => {
  const definition = genericDefinition as unknown as ScatterChartDefinition;
  const { series, scatterChartColors: colors, chartBackground } = definition;

  if (!colors || colors.series.length === 0) return {};

  const scatterSeries = series.map(createScatterSeries);

  return {
    ...(chartBackground !== undefined ? { backgroundColor: chartBackground } : {}),
    animation: true,
    animationThreshold: SCATTER_CHART_CONFIG.animationThreshold,
    animationDuration: SCATTER_CHART_CONFIG.animationDuration,
    animationDurationUpdate: SCATTER_CHART_CONFIG.animationDuration,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicOut',
    grid: {
      left: SCATTER_CHART_CONFIG.grid.left,
      right: SCATTER_CHART_CONFIG.grid.right,
      top: SCATTER_CHART_CONFIG.grid.top,
      bottom: SCATTER_CHART_CONFIG.grid.bottom,
      containLabel: true,
    },
    tooltip: {
      trigger: 'item',
      confine: true,
      formatter: formatTooltip,
      backgroundColor: colors.tooltipBackground,
      borderColor: colors.tooltipBorder,
      borderWidth: SCATTER_CHART_CONFIG.tooltipBorderWidth,
      textStyle: {
        color: colors.tooltipText,
      },
      axisPointer: {
        show: false,
        type: 'none',
        snap: false,
        lineStyle: {
          color: colors.axisText,
          width: SCATTER_CHART_CONFIG.crosshairWidth,
          type: 'dashed',
        },
        crossStyle: {
          color: colors.axisText,
          width: SCATTER_CHART_CONFIG.crosshairWidth,
          type: 'dashed',
        },
        label: {
          show: false,
          color: colors.tooltipText,
          backgroundColor: colors.tooltipBackground,
        },
      },
    },
    legend: {
      show: true,
      left: 'center',
      bottom: SCATTER_CHART_CONFIG.legend.bottom,
      itemWidth: SCATTER_CHART_CONFIG.legend.itemWidth,
      itemHeight: SCATTER_CHART_CONFIG.legend.itemHeight,
      itemGap: SCATTER_CHART_CONFIG.legend.itemGap,
      icon: 'circle',
      textStyle: {
        color: colors.axisText,
      },
    },
    xAxis: {
      type: 'value',
      scale: true,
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
          type: 'solid',
          color: colors.grid,
        },
      },
    },
    yAxis: {
      type: 'value',
      scale: false,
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
          type: 'solid',
          color: colors.grid,
        },
      },
    },
    series: scatterSeries,
  };
};
