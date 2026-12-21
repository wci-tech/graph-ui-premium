import { isFinite, isObject } from '@wci-tech/core-ui-premium';
import type { EChartsOption, PieSeriesOption } from 'echarts';

import type { EChartsDefinition } from '@/components/echarts/ECharts.types';

import { PIE_CHART_CONFIG } from './base/BasePieChart.constants';
import type { PieChartDefinition } from './base/BasePieChart.utils';

export const getPieConfig = (genericDefinition: EChartsDefinition): EChartsOption => {
  const definition = genericDefinition as unknown as PieChartDefinition;
  const { pieChartColors: colors, labels = [], data } = definition;

  if (!colors || colors.series.length === 0 || !Array.isArray(data)) {
    return {};
  }

  const series: PieSeriesOption = {
    id: 'pie-series-0',
    name: definition.label ?? 'Pie',
    type: 'pie',
    colorBy: 'data',
    radius: PIE_CHART_CONFIG.radius,
    center: [...PIE_CHART_CONFIG.center],
    left: PIE_CHART_CONFIG.layoutPadding,
    right: PIE_CHART_CONFIG.layoutPadding,
    top: PIE_CHART_CONFIG.layoutPadding,
    bottom: PIE_CHART_CONFIG.layoutPadding + PIE_CHART_CONFIG.legendSpace,
    avoidLabelOverlap: true,
    percentPrecision: PIE_CHART_CONFIG.percentagePrecision,
    stillShowZeroSum: false,
    itemStyle: {
      borderRadius: PIE_CHART_CONFIG.borderRadius,
      borderColor: colors.border,
      borderWidth: PIE_CHART_CONFIG.borderWidth,
    },
    emphasis: {
      focus: 'none',
      scale: true,
      scaleSize: PIE_CHART_CONFIG.emphasisScaleSize,
    },
    label: {
      show: true,
      position: 'inside',
      color: colors.label,
      fontSize: PIE_CHART_CONFIG.labelFontSize,
      formatter: (params: unknown): string => {
        if (!isObject(params) || typeof params['value'] !== 'number' || params['value'] <= 0) {
          return '';
        }

        return typeof params['percent'] === 'number' ? `${params['percent']}%` : '';
      },
    },
    labelLine: {
      show: false,
      length: PIE_CHART_CONFIG.labelLineLength,
      length2: PIE_CHART_CONFIG.labelLineLength2,
    },
    data: labels.map((label, index) => {
      const value = data[index];

      return {
        name: label,
        value: isFinite(value) && value >= 0 ? value : 0,
        itemStyle: {
          color: colors.series[index % colors.series.length] ?? colors.border,
        },
      };
    }),
  };

  return {
    color: [...colors.series],
    ...(definition.chartBackground !== undefined
      ? { backgroundColor: definition.chartBackground }
      : {}),
    animation: true,
    animationThreshold: 10000,
    animationDuration: PIE_CHART_CONFIG.animationDuration,
    animationDurationUpdate: PIE_CHART_CONFIG.animationDuration,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicOut',
    tooltip: {
      trigger: 'item',
      confine: true,
      formatter: '{b}: <b>{c}</b> ({d}%)',
      backgroundColor: colors.tooltipBackground,
      borderColor: colors.tooltipBorder,
      borderWidth: PIE_CHART_CONFIG.tooltipBorderWidth,
      textStyle: {
        color: colors.tooltipText,
      },
    },
    legend: {
      show: true,
      ...PIE_CHART_CONFIG.legend,
      textStyle: {
        color: colors.label,
        fontSize: PIE_CHART_CONFIG.labelFontSize,
      },
    },
    series: [series],
  };
};
