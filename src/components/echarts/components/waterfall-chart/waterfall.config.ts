import { isObject } from '@wci-tech/core-ui-premium';
import type { BarSeriesOption, EChartsOption } from 'echarts';

import type { EChartsDefinition } from '@/components/echarts/ECharts.types';

import { WATERFALL_CHART_CONFIG } from './base/BaseWaterfallChart.constants';
import type {
  WaterfallChartDefinition,
  WaterfallChartPoint,
} from './base/BaseWaterfallChart.utils';

type WaterfallSeriesData = NonNullable<BarSeriesOption['data']>;

interface WaterfallTooltipParam {
  readonly dataIndex?: number;
  readonly seriesId?: string;
  readonly seriesName?: string;
}

/**
 * The invisible baseline is the lower endpoint of each floating bar.
 * The visible series is its positive span; stackStrategy "all" joins
 * the two even when the lower endpoint is negative.
 */
const createHelperData = (points: WaterfallChartPoint[]): WaterfallSeriesData =>
  points.map((point) => Math.min(point.start, point.end));

const createValueData = (points: WaterfallChartPoint[]): WaterfallSeriesData =>
  points.map((point) => ({
    value: Math.abs(point.end - point.start),
    itemStyle: {
      color: point.color,
      borderRadius: WATERFALL_CHART_CONFIG.borderRadius,
    },
  }));

const getBarSizing = (definition: WaterfallChartDefinition) => ({
  ...(definition.barWidth !== undefined
    ? { barWidth: Math.min(definition.barWidth, definition.barMaxWidth) }
    : { barCategoryGap: WATERFALL_CHART_CONFIG.barCategoryGap }),
  barMaxWidth: definition.barMaxWidth,
});

const createHelperSeries = (definition: WaterfallChartDefinition): BarSeriesOption => ({
  id: 'waterfall-helper-series',
  name: 'Waterfall Helper',
  type: 'bar',
  stack: 'waterfall',
  stackStrategy: 'all',
  silent: true,
  barGap: '-100%',
  ...getBarSizing(definition),
  data: createHelperData(definition.points),
  itemStyle: {
    color: 'transparent',
    borderColor: 'transparent',
    borderWidth: 0,
  },
  label: { show: false },
  emphasis: {
    disabled: true,
  },
  tooltip: {
    show: false,
  },
  animation: false,
});

const createValueSeries = (definition: WaterfallChartDefinition): BarSeriesOption => {
  const colors = definition.waterfallChartColors.series;
  const totalColor = colors.length === 3 ? colors[2] : colors[0];

  return {
    id: 'waterfall-value-series',
    name: 'Waterfall',
    type: 'bar',
    stack: 'waterfall',
    stackStrategy: 'all',
    data: createValueData(definition.points),
    ...getBarSizing(definition),
    itemStyle: {
      ...(totalColor !== undefined ? { color: totalColor } : {}),
      borderWidth: WATERFALL_CHART_CONFIG.borderWidth,
    },
    label: {
      show: definition.showDataLabels,
      position: 'top',
      color: definition.waterfallChartColors.axisText,
      fontWeight: definition.boldLabels ? 'bold' : 'normal',
      formatter: (params) => {
        const point = definition.points[params.dataIndex];

        if (!point) return '';

        if (point.isTotal) return String(point.end);

        return `${point.change > 0 ? '+' : ''}${point.change}`;
      },
    },
    emphasis: {
      focus: 'series',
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

/** Resolves both item and axis tooltip payloads, excluding the invisible baseline. */
const formatWaterfallTooltip = (definition: WaterfallChartDefinition, params: unknown): string => {
  const items = Array.isArray(params) ? params : [params];

  const info = items.find(
    (item): item is WaterfallTooltipParam =>
      isObject(item) &&
      typeof item['dataIndex'] === 'number' &&
      item['seriesId'] !== 'waterfall-helper-series' &&
      item['seriesName'] !== 'Waterfall Helper',
  );

  if (!info || typeof info.dataIndex !== 'number') return '';

  const point = definition.points[info.dataIndex];

  if (!point) return '';

  const label = escapeHtml(definition.labels[info.dataIndex] ?? '');

  if (point.isTotal) {
    return `${label}<br/><strong>Total: ${point.end}</strong>`;
  }

  return `${label}<br/><strong>Change: ${point.change > 0 ? '+' : ''}${point.change}</strong><br/>Total: ${point.end}`;
};

/** Builds native Waterfall options, including the invisible baseline and visible changes. */
export const getWaterfallConfig = (definition: EChartsDefinition): EChartsOption => {
  const waterfallDefinition = definition as unknown as WaterfallChartDefinition;
  const colors = waterfallDefinition.waterfallChartColors;

  if (!colors || colors.series.length === 0) return {};

  return {
    ...(waterfallDefinition.chartBackground !== undefined
      ? { backgroundColor: waterfallDefinition.chartBackground }
      : {}),
    color: [...colors.series],
    animation: true,
    animationThreshold: WATERFALL_CHART_CONFIG.animationThreshold,
    animationDuration: WATERFALL_CHART_CONFIG.animationDuration,
    animationDurationUpdate: WATERFALL_CHART_CONFIG.animationDuration,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicOut',
    tooltip: {
      trigger: 'axis',
      confine: true,
      backgroundColor: colors.tooltipBackground,
      borderColor: colors.tooltipBorder,
      borderWidth: WATERFALL_CHART_CONFIG.tooltipBorderWidth,
      textStyle: {
        color: colors.tooltipText,
      },
      axisPointer: {
        show: false,
        type: 'none',
        snap: true,
        lineStyle: { color: colors.axisText, width: 1, type: 'dashed' },
        crossStyle: { color: colors.axisText, width: 1, type: 'dashed' },
        label: { show: false },
      },
      formatter: (params: unknown): string => formatWaterfallTooltip(waterfallDefinition, params),
    },
    legend: {
      show: waterfallDefinition.showLegend,
      data: ['Waterfall'],
      bottom: WATERFALL_CHART_CONFIG.legend.bottom,
      left: 'center',
      itemWidth: WATERFALL_CHART_CONFIG.legend.itemWidth,
      itemHeight: WATERFALL_CHART_CONFIG.legend.itemHeight,
      itemGap: WATERFALL_CHART_CONFIG.legend.itemGap,
      icon: 'circle',
      textStyle: {
        color: colors.axisText,
        fontWeight: waterfallDefinition.boldLegends ? 'bold' : 'normal',
      },
    },
    grid: {
      left: WATERFALL_CHART_CONFIG.grid.left,
      right: WATERFALL_CHART_CONFIG.grid.right,
      top: WATERFALL_CHART_CONFIG.grid.top,
      bottom: waterfallDefinition.showLegend
        ? WATERFALL_CHART_CONFIG.grid.bottom
        : WATERFALL_CHART_CONFIG.grid.bottomWithoutLegend,
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: [...waterfallDefinition.labels],
      axisLabel: {
        show: true,
        color: colors.axisText,
        margin: 12,
        hideOverlap: true,
        fontWeight: waterfallDefinition.boldLabels ? 'bold' : 'normal',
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
        alignWithLabel: true,
        lineStyle: {
          color: colors.axisLine,
        },
      },
      splitLine: {
        show: false,
        lineStyle: { color: colors.grid },
      },
    },
    yAxis: {
      type: 'value',
      scale: false,
      axisLabel: {
        show: true,
        color: colors.axisText,
        margin: 10,
        fontWeight: waterfallDefinition.boldLabels ? 'bold' : 'normal',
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
          color: colors.grid,
        },
      },
    },
    series: [createHelperSeries(waterfallDefinition), createValueSeries(waterfallDefinition)],
  };
};
