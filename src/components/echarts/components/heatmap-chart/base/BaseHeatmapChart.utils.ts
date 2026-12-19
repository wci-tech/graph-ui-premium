import { isFinite, isObject, isString, safeTrim } from '@wci-tech/core-ui-premium';
import type { EChartsOption } from 'echarts';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { createHeatmapLabelColorResolver } from '@/common/utils/heatmapLabelColor.utils';

import type {
  HeatmapCellSizeMode,
  HeatmapChartColors,
  HeatmapChartData,
  HeatmapChartOptions,
  HeatmapChartPoint,
  HeatmapChartResolvedColors,
  HeatmapChartSeries,
} from '../HeatmapChart.types';

import { HEATMAP_CHART_CONFIG } from './BaseHeatmapChart.constants';

export interface HeatmapChartResolvedPoint {
  readonly value: HeatmapChartPoint;
  readonly color?: string;
}

export interface HeatmapChartResolvedSeries extends Omit<HeatmapChartSeries, 'data'> {
  readonly data: readonly HeatmapChartResolvedPoint[];
}

export interface HeatmapChartDefinition {
  readonly type: 'heatmap';
  readonly xLabels: string[];
  readonly yLabels: string[];
  readonly series: HeatmapChartResolvedSeries[];
  readonly heatmapChartColors: HeatmapChartResolvedColors;
  readonly enableHover: boolean;
  readonly showLabels: boolean;
  readonly boldLabels: boolean;
  readonly usePalette: boolean;
  readonly cellSizeMode: HeatmapCellSizeMode;
  readonly cellMinSizeRatio: number;
  readonly cellGap: number;
  readonly cellBorderRadius: number;
  readonly crosshair: boolean;
  readonly resolveLabelColor: (fill: string, opacity?: number) => string;
}

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const asRecord = (value: unknown): Record<string, unknown> => (isObject(value) ? value : {});

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = safeTrim(styles.getPropertyValue(variableName));

  if (!value) {
    throw new Error(`[HeatmapChart] Missing required CSS variable "${variableName}".`);
  }

  return value;
};

const resolveColor = (styles: CSSStyleDeclaration, color: string): string => {
  const normalizedColor = safeTrim(color);
  const match = normalizedColor.match(CSS_VARIABLE_PATTERN);

  if (!match) return normalizedColor;

  const variableName = match[1];

  if (!variableName) return normalizedColor;

  const resolvedColor = safeTrim(styles.getPropertyValue(variableName));

  if (resolvedColor) return resolveColor(styles, resolvedColor);

  const fallback = safeTrim(match[2]);

  if (fallback) return resolveColor(styles, fallback);

  throw new Error(`[HeatmapChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): readonly string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

export const resolveHeatmapChartColors = (
  element: HTMLElement,
  colors?: HeatmapChartColors,
): HeatmapChartResolvedColors => {
  const styles = getComputedStyle(element);

  const resolveToken = (variableName: string): string =>
    resolveColor(styles, resolveCssVariable(styles, variableName));

  const series =
    colors?.series && colors.series.length > 0
      ? colors.series.map((color) => resolveColor(styles, color))
      : resolveDefaultSeriesColors(styles);

  return {
    series,
    axisText: colors?.axisText
      ? resolveColor(styles, colors.axisText)
      : resolveToken(CHART_TOKEN_VARIABLES.axisText),
    axisLine: colors?.axisLine
      ? resolveColor(styles, colors.axisLine)
      : resolveToken(CHART_TOKEN_VARIABLES.axisLine),
    grid: colors?.grid
      ? resolveColor(styles, colors.grid)
      : resolveToken(CHART_TOKEN_VARIABLES.grid),
    tooltipBackground: colors?.tooltipBackground
      ? resolveColor(styles, colors.tooltipBackground)
      : resolveToken(CHART_TOKEN_VARIABLES.tooltipBackground),
    tooltipText: colors?.tooltipText
      ? resolveColor(styles, colors.tooltipText)
      : resolveToken(CHART_TOKEN_VARIABLES.tooltipText),
    tooltipBorder: colors?.tooltipBorder
      ? resolveColor(styles, colors.tooltipBorder)
      : resolveToken(CHART_TOKEN_VARIABLES.tooltipBorder),
  };
};

const resolveSeries = (
  element: HTMLElement,
  data: HeatmapChartData,
): HeatmapChartResolvedSeries[] => {
  const styles = getComputedStyle(element);

  return data.series.map((item) => ({
    ...item,
    data: item.data.flatMap((point) => {
      const value = 'value' in point ? point.value : point;
      const [x, y, intensity] = value;

      if (
        !Number.isInteger(x) ||
        !Number.isInteger(y) ||
        x < 0 ||
        y < 0 ||
        x >= data.xLabels.length ||
        y >= data.yLabels.length ||
        !isFinite(intensity)
      ) {
        return [];
      }

      const pointColor = ('color' in point ? point.color : undefined) ?? item.color;

      return [
        {
          value,
          ...(pointColor ? { color: resolveColor(styles, pointColor) } : {}),
        },
      ];
    }),
  }));
};

export const createHeatmapChartDefinition = ({
  element,
  data,
  colors,
  options,
  getAccessibleTextColor,
}: {
  readonly element: HTMLElement;
  readonly data: HeatmapChartData;
  readonly colors: HeatmapChartResolvedColors;
  readonly options?: HeatmapChartOptions;
  readonly getAccessibleTextColor: (backgroundColor: string) => string;
}): HeatmapChartDefinition => {
  const backgroundColor = options?.backgroundColor ?? options?.chartBackground;

  const nativeBackground = isString(backgroundColor)
    ? resolveColor(getComputedStyle(element), backgroundColor)
    : undefined;

  return {
    type: 'heatmap',
    xLabels: [...data.xLabels],
    yLabels: [...data.yLabels],
    series: resolveSeries(element, data),
    heatmapChartColors: colors,
    enableHover: options?.enableHover ?? true,
    showLabels: options?.showLabels ?? true,
    boldLabels: options?.boldLabels ?? false,
    usePalette: options?.usePalette ?? true,
    cellSizeMode: options?.cellSizeMode ?? 'equal',
    cellMinSizeRatio: options?.cellMinSizeRatio ?? HEATMAP_CHART_CONFIG.cellMinSizeRatio,
    cellGap: Math.max(0, options?.cellGap ?? HEATMAP_CHART_CONFIG.cellGap),
    cellBorderRadius: Math.max(
      0,
      options?.cellBorderRadius ?? HEATMAP_CHART_CONFIG.cellBorderRadius,
    ),
    crosshair: options?.enableHover !== false && options?.crosshair === true,
    resolveLabelColor: createHeatmapLabelColorResolver(
      element,
      getAccessibleTextColor,
      nativeBackground,
    ),
  };
};

export const mergeHeatmapChartOptions = (
  generatedOptions: EChartsOption,
  options?: HeatmapChartOptions,
): HeatmapChartOptions => {
  const {
    enableHover = true,
    showLabels: _showLabels,
    boldLabels: _boldLabels,
    boldLegends,
    usePalette: _usePalette,
    cellSizeMode: _cellSizeMode,
    cellMinSizeRatio: _cellMinSizeRatio,
    cellGap: _cellGap,
    cellBorderRadius: _cellBorderRadius,
    crosshair = false,
    isBoxVisible: _isBoxVisible,
    chartBackground,
    xAxis,
    yAxis,
    tooltip,
    visualMap,
    grid,
    legend,
    axisPointer,
    ...rest
  } = options ?? {};

  const crosshairEnabled = enableHover && crosshair;

  const mergeAxis = (
    generated: EChartsOption['xAxis'] | EChartsOption['yAxis'],
    custom: EChartsOption['xAxis'] | EChartsOption['yAxis'],
  ) => {
    const base = asRecord(generated);
    const override = asRecord(custom);
    const basePointer = asRecord(base['axisPointer']);
    const customPointer = asRecord(override['axisPointer']);

    return {
      ...base,
      ...override,
      axisLabel: {
        ...asRecord(base['axisLabel']),
        ...asRecord(override['axisLabel']),
      },
      axisLine: {
        ...asRecord(base['axisLine']),
        ...asRecord(override['axisLine']),
        lineStyle: {
          ...asRecord(asRecord(base['axisLine'])['lineStyle']),
          ...asRecord(asRecord(override['axisLine'])['lineStyle']),
        },
      },
      axisPointer: {
        ...basePointer,
        ...customPointer,
        lineStyle: {
          ...asRecord(basePointer['lineStyle']),
          ...asRecord(customPointer['lineStyle']),
        },
        show: crosshairEnabled,
        triggerTooltip: false,
      },
    };
  };

  const generatedTooltip = asRecord(generatedOptions.tooltip);
  const customTooltip = asRecord(tooltip);
  const generatedVisualMap = asRecord(generatedOptions.visualMap);
  const customVisualMap = asRecord(visualMap);

  return {
    ...generatedOptions,
    ...(chartBackground !== undefined ? { backgroundColor: chartBackground } : {}),
    ...rest,
    height: options?.height ?? `var(--heatmap-chart-height, ${HEATMAP_CHART_CONFIG.defaultHeight})`,
    grid: Array.isArray(grid)
      ? grid
      : {
          ...asRecord(generatedOptions.grid),
          ...asRecord(grid),
        },
    xAxis: Array.isArray(xAxis) ? xAxis : mergeAxis(generatedOptions.xAxis, xAxis),
    yAxis: Array.isArray(yAxis) ? yAxis : mergeAxis(generatedOptions.yAxis, yAxis),
    axisPointer: {
      ...asRecord(generatedOptions.axisPointer),
      ...asRecord(axisPointer),
      show: crosshairEnabled,
      ...(enableHover ? {} : { triggerOn: 'none' as const }),
    },
    tooltip: Array.isArray(tooltip)
      ? tooltip
      : {
          ...generatedTooltip,
          ...customTooltip,
          textStyle: {
            ...asRecord(generatedTooltip['textStyle']),
            ...asRecord(customTooltip['textStyle']),
          },
          ...(enableHover ? {} : { show: false, triggerOn: 'none' as const }),
        },
    visualMap: Array.isArray(visualMap)
      ? visualMap
      : {
          ...generatedVisualMap,
          ...customVisualMap,
          inRange: {
            ...asRecord(generatedVisualMap['inRange']),
            ...asRecord(customVisualMap['inRange']),
          },
          textStyle: {
            ...asRecord(generatedVisualMap['textStyle']),
            ...(boldLegends !== undefined
              ? { fontWeight: boldLegends ? ('bold' as const) : ('normal' as const) }
              : {}),
            ...asRecord(customVisualMap['textStyle']),
          },
        },
    ...(legend !== undefined
      ? {
          legend: Array.isArray(legend)
            ? legend
            : {
                ...asRecord(generatedOptions.legend),
                ...asRecord(legend),
                textStyle: {
                  ...asRecord(generatedVisualMap['textStyle']),
                  ...asRecord(asRecord(generatedOptions.legend)['textStyle']),
                  ...(boldLegends !== undefined
                    ? { fontWeight: boldLegends ? ('bold' as const) : ('normal' as const) }
                    : {}),
                  ...asRecord(asRecord(legend)['textStyle']),
                },
              },
        }
      : {}),
  };
};
