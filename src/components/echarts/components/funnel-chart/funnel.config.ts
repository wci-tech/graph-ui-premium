import type { EChartsOption, FunnelSeriesOption } from 'echarts';
import type { TopLevelFormatterParams } from 'echarts/types/dist/shared';

import { FUNNEL_CHART_CONFIG } from './base/BaseFunnelChart.constants';
import type { FunnelChartDefinition } from './base/BaseFunnelChart.utils';

const getPercentage = (value: number, maxValue: number): number => {
  if (!Number.isFinite(value) || maxValue <= 0) return 0;
  if (maxValue <= 1) return Math.round(value * 100);

  return Math.round((value / maxValue) * 100);
};

/** Maps the resolved stage data and options to a native ECharts funnel series. */
const createSeries = (
  item: FunnelChartDefinition['series'][number],
  definition: FunnelChartDefinition,
  index: number,
): FunnelSeriesOption => {
  const maxValue = item.data.reduce(
    (max, value) => (Number.isFinite(value) ? Math.max(max, value) : max),
    0,
  );

  return {
    id: `funnel-series-${index}`,
    name: item.label || FUNNEL_CHART_CONFIG.name,
    type: 'funnel',
    orient: definition.horizontal ? 'horizontal' : 'vertical',
    left: FUNNEL_CHART_CONFIG.left,
    right: FUNNEL_CHART_CONFIG.right,
    top: FUNNEL_CHART_CONFIG.top,
    bottom: definition.showLegend
      ? FUNNEL_CHART_CONFIG.bottom
      : FUNNEL_CHART_CONFIG.bottomWithoutLegend,
    min: FUNNEL_CHART_CONFIG.min,
    max: maxValue || 1,
    minSize: definition.minSize,
    maxSize: definition.maxSize,
    sort: definition.sort,
    gap: definition.gap,
    funnelAlign: definition.funnelAlign,
    label: {
      show: definition.showDataLabels,
      position: 'inside',
      color: definition.funnelChartColors.tooltipText,
      fontSize: FUNNEL_CHART_CONFIG.labelFontSize,
      fontWeight: definition.boldLabels ? 'bold' : 'normal',
      lineHeight: FUNNEL_CHART_CONFIG.labelLineHeight,
      formatter: ({ name, value }) => `${name}\n${getPercentage(Number(value), maxValue)}%`,
    },
    labelLine: {
      show: true,
      length: FUNNEL_CHART_CONFIG.labelLineLength,
      length2: FUNNEL_CHART_CONFIG.labelLineLength2,
      lineStyle: {
        color: definition.funnelChartColors.axisLine,
        width: 1,
        type: 'solid',
      },
    },
    emphasis: {
      disabled: true,
    },
    itemStyle: {
      borderColor: definition.funnelChartColors.axisLine,
      borderWidth: FUNNEL_CHART_CONFIG.borderWidth,
    },
    data: definition.labels.map((label, dataIndex) => ({
      name: label,
      value: item.data[dataIndex] ?? 0,
      itemStyle: {
        color:
          item.colors[dataIndex] ??
          definition.funnelChartColors.series[
            dataIndex % definition.funnelChartColors.series.length
          ],
      },
      label: {
        color: item.labelColors[dataIndex] ?? definition.funnelChartColors.tooltipText,
      },
    })),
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
  const title = escapeHtml(String(items[0]?.name ?? ''));
  const rows = items.map((item) => {
    const marker = typeof item.marker === 'string' ? item.marker : '';
    const value =
      typeof item.value === 'number' ? item.value.toLocaleString() : String(item.value ?? '');

    return `${marker}${escapeHtml(String(item.seriesName ?? FUNNEL_CHART_CONFIG.name))}: ${escapeHtml(value)}`;
  });

  return [title, ...rows].filter(Boolean).join('<br/>');
};

/** Creates the native funnel options from resolved semantic colors and data. */
export const getFunnelConfig = (definition: FunnelChartDefinition): EChartsOption => {
  const { funnelChartColors: colors } = definition;

  return {
    ...(definition.chartBackground !== undefined
      ? { backgroundColor: definition.chartBackground }
      : {}),
    color: [...colors.series],
    animation: true,
    animationDuration: FUNNEL_CHART_CONFIG.animationDuration,
    animationDurationUpdate: FUNNEL_CHART_CONFIG.animationDuration,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicOut',
    grid: { show: false },
    xAxis: { show: false, type: 'value' },
    yAxis: { show: false, type: 'category' },
    tooltip: {
      trigger: 'item',
      confine: true,
      formatter: formatTooltip,
      backgroundColor: colors.tooltipBackground,
      borderColor: colors.tooltipBorder,
      borderWidth: 1,
      textStyle: { color: colors.tooltipText },
    },
    legend: {
      show: definition.showLegend,
      bottom: FUNNEL_CHART_CONFIG.legendBottom,
      left: 'center',
      type: 'scroll',
      icon: 'circle',
      itemWidth: FUNNEL_CHART_CONFIG.legendBoxWidth,
      itemHeight: FUNNEL_CHART_CONFIG.legendBoxHeight,
      itemGap: FUNNEL_CHART_CONFIG.legendPadding,
      pageIconColor: colors.axisText,
      pageIconInactiveColor: colors.axisLine,
      pageTextStyle: { color: colors.axisText },
      textStyle: {
        color: colors.axisText,
        fontSize: FUNNEL_CHART_CONFIG.legendFontSize,
        fontWeight: definition.boldLegends ? 'bold' : 'normal',
      },
    },
    series: definition.series.map((item, index) => createSeries(item, definition, index)),
  };
};
