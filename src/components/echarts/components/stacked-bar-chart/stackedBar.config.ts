import { compactObject, isFinite, isString } from '@wci-tech/core-ui-premium';
import type { BarSeriesOption, EChartsOption } from 'echarts';
import type { TopLevelFormatterParams } from 'echarts/types/dist/shared';

import { STACKED_BAR_CHART_CONFIG } from './base/BaseStackedBarChart.constants';
import type { StackedBarChartDefinition } from './base/BaseStackedBarChart.utils';

/**
 * Maps one normalized series to a native stacked bar series, preserving the
 * terminal-series radius, width constraints and resolved label contrast.
 */
const createSeries = (
  item: StackedBarChartDefinition['series'][number],
  index: number,
  definition: StackedBarChartDefinition,
): BarSeriesOption => {
  const isTerminalSeries = index === definition.series.length - 1;
  const borderRadius = item.borderRadius ?? STACKED_BAR_CHART_CONFIG.borderRadius;

  const resolvedBorderRadius = isTerminalSeries
    ? definition.horizontal
      ? [0, borderRadius, borderRadius, 0]
      : [borderRadius, borderRadius, 0, 0]
    : 0;

  return compactObject({
    id: `stacked-bar-series-${index}`,
    name: item.label,
    type: 'bar',
    stack: definition.stackId,
    data: Array.from(item.data),
    ...(definition.barWidth !== undefined
      ? {
          barWidth: Math.min(definition.barWidth, definition.maxBarWidth),
        }
      : {}),
    barMaxWidth: definition.maxBarWidth,
    itemStyle: {
      color: item.color,
      borderColor: item.color,
      borderWidth: STACKED_BAR_CHART_CONFIG.borderWidth,
      borderRadius: resolvedBorderRadius,
    },
    label: {
      show: definition.showDataLabels,
      position: 'inside',
      color: item.labelColor,
      fontWeight: 'bold',
    },
    emphasis: {
      focus: 'series',
      itemStyle: {
        color: item.color,
        borderRadius: resolvedBorderRadius,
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
    universalTransition: {
      enabled: true,
    },
  }) as BarSeriesOption;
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

/**
 * Formats the hovered category's original numeric series and visible total.
 *
 * @param params - ECharts tooltip data for the current category.
 * @returns Escaped tooltip content.
 */
const formatTooltip = (params: TopLevelFormatterParams): string => {
  const items = Array.isArray(params) ? params : [params];
  const title = escapeHtml(String(items[0]?.name ?? ''));

  const rows = items.map((item) => {
    const marker = isString(item.marker) ? item.marker : '';

    return `${marker}${escapeHtml(String(item.seriesName ?? 'Dataset'))}: ${escapeHtml(String(item.value ?? '-'))}`;
  });

  const total = items.reduce((sum, item) => sum + (isFinite(item.value) ? item.value : 0), 0);

  return [title, ...rows, `<strong>Total: ${total}</strong>`].filter(Boolean).join('<br/>');
};

/**
 * Builds the ECharts stacked-bar option using the resolved native definition.
 *
 * @param definition - Normalized chart data and resolved chart settings.
 * @returns Native ECharts configuration.
 */
export const getStackedBarConfig = (definition: StackedBarChartDefinition): EChartsOption => {
  const {
    labels,
    series,
    horizontal,
    showLegend,
    boldLabels,
    boldLegends,
    chartBackground,
    stackedBarChartColors: colors,
  } = definition;

  if (colors.series.length === 0) {
    return {};
  }

  const chartSeries = series.map((item, index) => createSeries(item, index, definition));

  const grid = horizontal
    ? STACKED_BAR_CHART_CONFIG.grid.horizontal
    : STACKED_BAR_CHART_CONFIG.grid.vertical;

  const categoryAxis = {
    type: 'category' as const,
    data: Array.from(labels),
    boundaryGap: true,
    inverse: horizontal,
    axisLabel: {
      show: true,
      color: colors.axisText,
      margin: 12,
      hideOverlap: true,
      fontWeight: boldLabels ? ('bold' as const) : ('normal' as const),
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
  };

  const valueAxis = {
    type: 'value' as const,
    axisLabel: {
      show: true,
      color: colors.axisText,
      margin: 10,
      fontWeight: boldLabels ? ('bold' as const) : ('normal' as const),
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
      onZero: false,
      lineStyle: {
        color: colors.axisLine,
      },
    },
    splitLine: {
      show: true,
      lineStyle: {
        type: 'solid' as const,
        color: colors.grid,
      },
    },
  };

  return {
    ...(chartBackground !== undefined ? { backgroundColor: chartBackground } : {}),
    color: [...colors.series],
    animation: true,
    animationThreshold: 10000,
    animationDuration: STACKED_BAR_CHART_CONFIG.animationDuration,
    animationDurationUpdate: STACKED_BAR_CHART_CONFIG.animationDuration,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicOut',
    tooltip: {
      trigger: 'axis',
      confine: true,
      formatter: formatTooltip,
      backgroundColor: colors.tooltipBackground,
      borderColor: colors.tooltipBorder,
      borderWidth: 1,
      textStyle: {
        color: colors.tooltipText,
      },
      axisPointer: {
        show: false,
        type: 'none',
        snap: true,
        lineStyle: {
          color: colors.axisText,
          width: 1,
          type: 'dashed',
        },
        crossStyle: {
          color: colors.axisText,
          width: 1,
          type: 'dashed',
        },
        label: { show: false },
      },
    },
    legend: {
      show: showLegend,
      bottom: STACKED_BAR_CHART_CONFIG.legend.bottom,
      left: 'center',
      type: 'scroll',
      itemWidth: STACKED_BAR_CHART_CONFIG.legend.itemWidth,
      itemHeight: STACKED_BAR_CHART_CONFIG.legend.itemHeight,
      itemGap: STACKED_BAR_CHART_CONFIG.legend.itemGap,
      icon: 'circle',
      pageIconColor: colors.axisText,
      pageIconInactiveColor: colors.axisLine,
      pageTextStyle: { color: colors.axisText },
      textStyle: {
        color: colors.axisText,
        fontWeight: boldLegends ? 'bold' : 'normal',
      },
    },
    grid: {
      ...grid,
      bottom: showLegend ? grid.bottom : STACKED_BAR_CHART_CONFIG.grid.bottomWithoutLegend,
      containLabel: true,
    },
    xAxis: horizontal ? valueAxis : categoryAxis,
    yAxis: horizontal ? categoryAxis : valueAxis,
    series: chartSeries,
  };
};
