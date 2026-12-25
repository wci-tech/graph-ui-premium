import type { EChartsOption, LineSeriesOption } from 'echarts';
import type { TopLevelFormatterParams } from 'echarts/types/dist/shared';
import * as echarts from 'echarts';

import { compactObject, isFinite, isString } from '@wci-tech/core-ui-premium';

import { STACKED_AREA_CHART_CONFIG } from '@/components/echarts/components/stacked-area-chart/base/BaseStackedAreaChart.constants';
import type { StackedAreaChartDefinition } from '@/components/echarts/components/stacked-area-chart/base/BaseStackedAreaChart.utils';
import { getEChartsAlphaColor } from '@/components/echarts/utils/EChartsPointHalo.utils';

const createStackedAreaGradient = (
  color: string,
  opacity: number,
): echarts.graphic.LinearGradient =>
  new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    {
      offset: 0,
      color: opacity === 0 ? 'transparent' : getEChartsAlphaColor(color, opacity),
    },
    {
      offset: 1,
      color:
        opacity === 0
          ? 'transparent'
          : getEChartsAlphaColor(
              color,
              Math.min(opacity, STACKED_AREA_CHART_CONFIG.gradientEndOpacity),
            ),
    },
  ]);

const createSeries = (
  item: StackedAreaChartDefinition['series'][number],
  index: number,
  appearance: StackedAreaChartDefinition['appearance'],
  fillOpacity: number,
): LineSeriesOption => {
  const pointRadius = Math.max(0, item.pointRadius ?? STACKED_AREA_CHART_CONFIG.pointRadius);
  const pointHoverRadius = Math.max(
    0,
    item.pointHoverRadius ?? Math.max(pointRadius, STACKED_AREA_CHART_CONFIG.pointHoverRadius),
  );

  const borderWidth = item.borderWidth ?? STACKED_AREA_CHART_CONFIG.lineWidth;

  return compactObject({
    id: `stacked-area-series-${index}`,
    name: item.label,
    type: 'line',
    stack: STACKED_AREA_CHART_CONFIG.stackId,
    data: item.data,
    smooth:
      item.tension ??
      (appearance === 'basic'
        ? STACKED_AREA_CHART_CONFIG.basicSmoothness
        : STACKED_AREA_CHART_CONFIG.smoothSmoothness),
    showSymbol: pointRadius > 0,
    showAllSymbol: true,
    symbol: pointRadius > 0 ? 'circle' : 'none',
    symbolSize: pointRadius * 2,
    itemStyle: {
      color: item.pointColor,
      borderColor: item.pointColor,
      borderWidth: 0,
    },
    emphasis: {
      focus: 'none',
      scale:
        pointRadius > 0 && pointHoverRadius > pointRadius ? pointHoverRadius / pointRadius : false,
      itemStyle: {
        color: item.pointColor,
        borderColor: getEChartsAlphaColor(item.pointColor, STACKED_AREA_CHART_CONFIG.haloOpacity),
        borderWidth: STACKED_AREA_CHART_CONFIG.haloRadius,
        borderType: 'solid',
      },
      lineStyle: {
        color: item.color,
        width: borderWidth,
      },
    },
    blur: {
      itemStyle: {
        opacity: 1,
      },
      lineStyle: {
        opacity: 1,
      },
      areaStyle: {
        opacity: 1,
      },
    },
    lineStyle: {
      width: borderWidth,
      color: item.color,
    },
    areaStyle: {
      color: createStackedAreaGradient(item.color, fillOpacity),
      opacity: 1,
    },
  }) as LineSeriesOption;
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
    const marker = isString(item.marker) ? item.marker : '';

    return `${marker}${escapeHtml(String(item.seriesName ?? 'Dataset'))}: ${escapeHtml(String(item.value ?? '-'))}`;
  });

  const total = items.reduce((sum, item) => sum + (isFinite(item.value) ? item.value : 0), 0);

  return [title, ...rows, `<strong>Total: ${total}</strong>`].filter(Boolean).join('<br/>');
};

export const getStackedAreaConfig = (definition: StackedAreaChartDefinition): EChartsOption => {
  const { labels, series, appearance, stackedAreaChartColors: colors } = definition;

  if (colors.series.length === 0) {
    return {};
  }

  const requestedOpacity = definition.fillOpacity ?? STACKED_AREA_CHART_CONFIG.gradientStartOpacity;
  const fillOpacity = isFinite(requestedOpacity)
    ? Math.min(1, Math.max(0, requestedOpacity))
    : STACKED_AREA_CHART_CONFIG.gradientStartOpacity;

  return {
    ...(definition.chartBackground !== undefined
      ? { backgroundColor: definition.chartBackground }
      : {}),
    color: [...colors.series],
    animation: true,
    animationThreshold: 10000,
    animationDuration: STACKED_AREA_CHART_CONFIG.animationDuration,
    animationDurationUpdate: STACKED_AREA_CHART_CONFIG.animationDuration,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicOut',
    tooltip: {
      trigger: 'axis',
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
        snap: true,
        lineStyle: { color: colors.axisText, width: 1, type: 'dashed' },
        crossStyle: { color: colors.axisText, width: 1, type: 'dashed' },
        label: { show: false },
      },
      formatter: formatTooltip,
    },
    legend: {
      show: true,
      type: 'scroll',
      top: STACKED_AREA_CHART_CONFIG.legend.top,
      left: 'center',
      itemWidth: STACKED_AREA_CHART_CONFIG.legend.itemWidth,
      itemHeight: STACKED_AREA_CHART_CONFIG.legend.itemHeight,
      itemGap: STACKED_AREA_CHART_CONFIG.legend.itemGap,
      icon: 'circle',
      pageIconColor: colors.axisText,
      pageIconInactiveColor: colors.axisLine,
      pageTextStyle: { color: colors.axisText },
      textStyle: {
        color: colors.axisText,
      },
    },
    grid: {
      left: STACKED_AREA_CHART_CONFIG.grid.left,
      right: STACKED_AREA_CHART_CONFIG.grid.right,
      top: STACKED_AREA_CHART_CONFIG.grid.top,
      bottom: STACKED_AREA_CHART_CONFIG.grid.bottom,
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: labels,
      boundaryGap: false,
      axisLabel: {
        show: true,
        color: colors.axisText,
        margin: 12,
        interval: 0,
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
      axisLabel: {
        show: true,
        color: colors.axisText,
        margin: 10,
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
    series: series.map((item, index) => createSeries(item, index, appearance, fillOpacity)),
  };
};
