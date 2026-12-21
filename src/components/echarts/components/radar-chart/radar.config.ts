import type { EChartsOption, RadarComponentOption, RadarSeriesOption } from 'echarts';

import { compactObject, isFinite } from '@wci-tech/core-ui-premium';

import type { EChartsDefinition } from '@/components/echarts/ECharts.types';
import { getEChartsAlphaColor } from '@/components/echarts/utils/EChartsPointHalo.utils';

import { RADAR_CHART_CONFIG } from './base/BaseRadarChart.constants';
import type { RadarChartDefinition, RadarChartResolvedSeries } from './base/BaseRadarChart.utils';

export type RadarDataItem = NonNullable<RadarSeriesOption['data']>[number];

type ResolvedRadarChartDefinition = RadarChartDefinition & {
  readonly series: RadarChartResolvedSeries[];
};

const getValueRange = (series: RadarChartResolvedSeries[]) => {
  const range = series.reduce(
    (current, item) =>
      item.data.reduce(
        (bounds, value) =>
          isFinite(value)
            ? {
                min: Math.min(bounds.min, value),
                max: Math.max(bounds.max, value),
              }
            : bounds,
        current,
      ),
    { min: 0, max: Number(RADAR_CHART_CONFIG.minimumMaxValue) },
  );

  return {
    min: range.min,
    max: Math.ceil(range.max * RADAR_CHART_CONFIG.maxValueScale),
  };
};

export const getRadarPointSymbolSize = (): number => RADAR_CHART_CONFIG.pointSize;

export const getRadarPointHoverSymbolSize = (): number =>
  RADAR_CHART_CONFIG.pointSize * RADAR_CHART_CONFIG.pointHoverScale;

const createRadarDataItem = ({
  item,
  index,
}: {
  readonly item: RadarChartResolvedSeries;
  readonly index: number;
}): RadarDataItem => {
  const color = item.color;
  const pointColor = item.pointColor ?? color;
  const borderWidth = item.borderWidth ?? RADAR_CHART_CONFIG.lineWidth;
  const symbolSize =
    item.pointRadius !== undefined ? Math.max(0, item.pointRadius * 2) : getRadarPointSymbolSize();

  return compactObject({
    value: [...item.data],
    name: item.label ?? item.name ?? `Series ${index + 1}`,
    symbol: 'circle',
    symbolSize,

    itemStyle: {
      color: pointColor,
      borderColor: pointColor,
      borderWidth: 0,
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
    },

    lineStyle: {
      color,
      width: borderWidth,
    },

    areaStyle: {
      color,
      opacity: RADAR_CHART_CONFIG.areaOpacity,
    },

    emphasis: {
      focus: 'none',

      itemStyle: {
        color: pointColor,
        borderColor: getEChartsAlphaColor(pointColor, RADAR_CHART_CONFIG.haloOpacity),
        borderWidth: RADAR_CHART_CONFIG.haloRadius,
        borderType: 'solid',
        shadowBlur: 0,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
      },

      lineStyle: {
        color,
        width: borderWidth,
      },

      areaStyle: {
        color,
        opacity: RADAR_CHART_CONFIG.areaOpacity,
      },
    },
  }) as RadarDataItem;
};

export const getRadarConfig = (genericDefinition: EChartsDefinition): EChartsOption => {
  const definition = genericDefinition as ResolvedRadarChartDefinition;
  const colors = definition.radarChartColors;

  if (!colors || colors.series.length === 0) return {};

  const { labels = [], boldLabels, boldLegends, showLegend = true, chartBackground } = definition;

  const series: RadarChartResolvedSeries[] = definition.series ?? [];
  const range = getValueRange(series);

  const radar: RadarComponentOption = {
    indicator: labels.map((label) => ({
      name: String(label),
      ...range,
    })),

    shape: 'polygon',
    radius: RADAR_CHART_CONFIG.radius,
    center: showLegend ? [...RADAR_CHART_CONFIG.center] : ['50%', '50%'],
    axisNameGap: RADAR_CHART_CONFIG.labelPadding,
    splitNumber: RADAR_CHART_CONFIG.splitNumber,

    axisName: {
      color: colors.axisText,
      fontSize: RADAR_CHART_CONFIG.labelFontSize,
      fontWeight: boldLabels ? 'bold' : 'normal',
    },

    // Keep radial spoke lines hidden.
    axisLine: {
      show: false,
      lineStyle: {
        color: colors.axisLine,
      },
    },

    splitLine: {
      show: true,
      lineStyle: {
        color: [colors.grid],
      },
    },

    splitArea: {
      show: false,
    },
  };

  const radarSeries: RadarSeriesOption = {
    id: 'radar-series',
    type: 'radar',

    data: series.map((item, index) =>
      createRadarDataItem({
        item,
        index,
      }),
    ),

    symbol: 'circle',
    symbolSize: RADAR_CHART_CONFIG.pointSize,

    itemStyle: {
      borderWidth: 0,
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
    },

    emphasis: {
      focus: 'none',

      itemStyle: {
        borderWidth: RADAR_CHART_CONFIG.haloRadius,
        shadowBlur: 0,
        shadowOffsetX: 0,
        shadowOffsetY: 0,
      },
    },

    blur: {
      lineStyle: {
        opacity: 1,
      },

      itemStyle: {
        opacity: 1,
      },

      areaStyle: {
        opacity: RADAR_CHART_CONFIG.areaOpacity,
      },
    },

    select: {
      disabled: true,
    },
  };

  return {
    ...(chartBackground !== undefined ? { backgroundColor: chartBackground } : {}),

    animation: true,
    animationDuration: RADAR_CHART_CONFIG.animationDuration,
    animationDurationUpdate: RADAR_CHART_CONFIG.animationDuration,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicOut',

    color: [...colors.series],

    tooltip: {
      trigger: 'item',
      confine: true,
      backgroundColor: colors.tooltipBackground,
      borderColor: colors.tooltipBorder,
      borderWidth: RADAR_CHART_CONFIG.tooltipBorderWidth,

      textStyle: {
        color: colors.tooltipText,
      },

      axisPointer: {
        show: false,
      },
    },

    legend: {
      show: showLegend,
      bottom: RADAR_CHART_CONFIG.legend.bottom,
      left: 'center',
      itemWidth: RADAR_CHART_CONFIG.legend.itemWidth,
      itemHeight: RADAR_CHART_CONFIG.legend.itemHeight,
      itemGap: RADAR_CHART_CONFIG.legend.itemGap,
      icon: 'circle',

      textStyle: {
        color: colors.axisText,
        fontSize: RADAR_CHART_CONFIG.labelFontSize,
        fontWeight: boldLegends ? 'bold' : 'normal',
      },
    },

    radar,

    series: [radarSeries],
  };
};
