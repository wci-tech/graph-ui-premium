import { isObject, isString } from '@wci-tech/core-ui-premium';
import type {
  CustomSeriesOption,
  EChartsOption,
  XAXisComponentOption,
  YAXisComponentOption,
} from 'echarts';

import type { EChartsDefinition } from '@/components/echarts/ECharts.types';
import { getEChartsAlphaColor } from '@/components/echarts/utils/EChartsPointHalo.utils';

import { HEATMAP_CHART_CONFIG } from './base/BaseHeatmapChart.constants';
import type {
  HeatmapChartDefinition,
  HeatmapChartResolvedPoint,
} from './base/BaseHeatmapChart.utils';

const getDefinition = (definition: EChartsDefinition): HeatmapChartDefinition =>
  definition as unknown as HeatmapChartDefinition;

const getValueRange = (data: readonly HeatmapChartResolvedPoint[]) =>
  data.reduce(
    (range, { value }) => ({
      min: Math.min(range.min, value[2]),
      max: Math.max(range.max, value[2]),
    }),
    {
      min: Number(HEATMAP_CHART_CONFIG.minValue),
      max: Number(HEATMAP_CHART_CONFIG.maxValue),
    },
  );

const getCellSizeRatio = (value: number, minSizeRatio: number): number => {
  const safeMinRatio = Math.min(Math.max(minSizeRatio, HEATMAP_CHART_CONFIG.minCellSizeRatio), 1);
  const safeValue =
    Math.min(Math.max(value, HEATMAP_CHART_CONFIG.minValue), HEATMAP_CHART_CONFIG.maxValue) /
    HEATMAP_CHART_CONFIG.maxValue;

  return safeMinRatio + safeValue * (1 - safeMinRatio);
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

const formatTooltip = (params: unknown, definition: HeatmapChartDefinition): string => {
  const item: unknown = Array.isArray(params) ? params[0] : params;

  if (!isObject(item) || !Array.isArray(item['value'])) {
    return '';
  }

  const xIndex = Number(item['value'][0]);
  const yIndex = Number(item['value'][1]);
  const heatValue = Number(item['value'][2]);
  const xLabel = definition.xLabels[xIndex] ?? String(xIndex);
  const yLabel = definition.yLabels[yIndex] ?? String(yIndex);

  return `${escapeHtml(xLabel)} / ${escapeHtml(yLabel)}: <b>${heatValue}</b>`;
};

const createAxis = ({
  labels,
  definition,
}: {
  readonly labels: readonly string[];
  readonly definition: HeatmapChartDefinition;
}): XAXisComponentOption | YAXisComponentOption => {
  const { heatmapChartColors: colors, boldLabels, crosshair } = definition;

  return {
    type: 'category',
    data: [...labels],
    boundaryGap: true,
    splitArea: { show: false },
    splitLine: {
      show: false,
      lineStyle: { color: colors.grid },
    },
    axisLine: {
      show: true,
      lineStyle: { color: colors.axisLine },
    },
    axisTick: { show: false },
    axisLabel: {
      color: colors.axisText,
      fontSize: HEATMAP_CHART_CONFIG.labelFontSize,
      fontWeight: boldLabels ? 'bold' : 'normal',
    },
    axisPointer: {
      show: crosshair,
      type: 'line',
      snap: true,
      triggerTooltip: false,
      lineStyle: {
        color: colors.axisText,
        width: HEATMAP_CHART_CONFIG.crosshairWidth,
        type: 'dashed',
      },
      label: { show: false },
    },
  };
};

/**
 * Both size modes use the existing custom rectangle renderer, so gaps,
 * corner radii and accessible value labels are supported in either mode.
 */
const createHeatmapSeries = ({
  definition,
  data,
  seriesName,
}: {
  readonly definition: HeatmapChartDefinition;
  readonly data: readonly HeatmapChartResolvedPoint[];
  readonly seriesName: string;
}): CustomSeriesOption => {
  const { heatmapChartColors: colors, resolveLabelColor } = definition;
  const primaryColor = colors.series[0] ?? colors.axisLine;

  return {
    name: seriesName,
    type: 'custom',
    coordinateSystem: 'cartesian2d',
    silent: !definition.enableHover,
    data: data.map(({ value, color }) => ({
      value: [...value],
      ...(color ? { itemStyle: { color } } : {}),
    })),
    encode: {
      x: 0,
      y: 1,
      tooltip: 2,
    },
    renderItem: (params, api) => {
      const value = Number(api.value(2));
      const [x, y] = api.coord([Number(api.value(0)), Number(api.value(1))]);
      const size = api.size?.([1, 1]) ?? [24, 24];

      const ratio =
        definition.cellSizeMode === 'value'
          ? getCellSizeRatio(value, definition.cellMinSizeRatio)
          : 1;

      const cellWidth = Array.isArray(size)
        ? Math.abs(Number(size[0] ?? 24))
        : Math.abs(Number(size));

      const cellHeight = Array.isArray(size)
        ? Math.abs(Number(size[1] ?? 24))
        : Math.abs(Number(size));

      const width = Math.max(cellWidth - definition.cellGap, 0) * ratio;
      const height = Math.max(cellHeight - definition.cellGap, 0) * ratio;

      if (x === undefined || y === undefined || width <= 0 || height <= 0) return;

      const pointColor = data[params.dataIndex]?.color;
      const style = api.style();
      const fill = pointColor ?? ('fill' in style ? style.fill : undefined) ?? primaryColor;
      const opacity = typeof style.opacity === 'number' ? style.opacity : 1;

      return {
        type: 'rect',
        shape: {
          x: x - width / 2,
          y: y - height / 2,
          width,
          height,
          r: Math.min(definition.cellBorderRadius, width / 2, height / 2),
        },
        style: {
          ...style,
          fill,
          stroke: colors.grid,
          lineWidth: definition.cellGap > 0 ? 1 : 0,
        },
        emphasis: {
          style: {
            shadowBlur: 10,
            shadowColor: getEChartsAlphaColor(colors.axisText, 0.35),
          },
        },
        // Keep the accessible label attached to the cell in both size modes.
        ...(definition.showLabels
          ? {
              textContent: {
                type: 'text' as const,
                silent: true,
                style: {
                  text: String(value),
                  fill: resolveLabelColor(isString(fill) ? fill : primaryColor, opacity),
                  fontSize: HEATMAP_CHART_CONFIG.labelFontSize,
                  fontWeight: definition.boldLabels ? ('bold' as const) : ('normal' as const),
                },
              },
              textConfig: { position: 'inside' as const },
            }
          : {}),
      };
    },
  };
};

export const getHeatmapConfig = (genericDefinition: EChartsDefinition): EChartsOption => {
  const definition = getDefinition(genericDefinition);
  const { heatmapChartColors: colors } = definition;
  const data = definition.series.flatMap((series) => series.data);
  const firstSeries = definition.series[0];
  const seriesName = firstSeries?.label ?? firstSeries?.name ?? 'Heatmap';
  const { min, max } = getValueRange(data);
  const primaryColor = colors.series[0] ?? colors.axisLine;

  const palette = definition.usePalette
    ? [...colors.series]
    : [getEChartsAlphaColor(primaryColor, HEATMAP_CHART_CONFIG.minCellOpacity), primaryColor];

  return {
    animation: true,
    animationDuration: HEATMAP_CHART_CONFIG.animationDuration,
    animationDurationUpdate: HEATMAP_CHART_CONFIG.animationDuration,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicOut',
    grid: {
      ...HEATMAP_CHART_CONFIG.grid,
      containLabel: true,
    },
    // Category axis pointers are independent of the item tooltip, so crosshair
    // never replaces the hovered cell's value with an entire row or column.
    axisPointer: {
      show: definition.crosshair,
      triggerOn: definition.enableHover ? 'mousemove|click' : 'none',
      label: { show: false },
    },
    tooltip: {
      show: definition.enableHover,
      trigger: 'item',
      position: 'top',
      confine: true,
      backgroundColor: colors.tooltipBackground,
      borderColor: colors.tooltipBorder,
      borderWidth: HEATMAP_CHART_CONFIG.tooltipBorderWidth,
      textStyle: { color: colors.tooltipText },
      formatter: (params: unknown) => formatTooltip(params, definition),
    },
    xAxis: createAxis({
      labels: definition.xLabels,
      definition,
    }) as XAXisComponentOption,
    yAxis: {
      ...createAxis({ labels: definition.yLabels, definition }),
      inverse: true,
    } as YAXisComponentOption,
    visualMap: {
      min,
      max,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: HEATMAP_CHART_CONFIG.visualMap.bottom,
      dimension: 2,
      inRange: { color: palette },
      textStyle: { color: colors.axisText },
    },
    series: [createHeatmapSeries({ definition, data, seriesName })],
  };
};
