import { isObject, safeTrim } from '@wci-tech/core-ui-premium';
import type { BarSeriesOption, EChartsOption, TooltipComponentOption } from 'echarts';
import type { AxisPointerOption } from 'echarts/types/dist/shared';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';

import type {
  WaterfallChartColors,
  WaterfallChartData,
  WaterfallChartOptions,
  WaterfallChartResolvedColors,
} from '../WaterfallChart.types';

import { WATERFALL_CHART_CONFIG } from './BaseWaterfallChart.constants';

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const asRecord = (value: unknown): Record<string, unknown> => (isObject(value) ? value : {});

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = safeTrim(styles.getPropertyValue(variableName));

  if (!value) {
    throw new Error(`[WaterfallChart] Missing required CSS variable "${variableName}".`);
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

  throw new Error(`[WaterfallChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

/** Resolves the shared palette and semantic color tokens at the chart wrapper. */
export const resolveWaterfallChartColors = (
  element: HTMLElement,
  colors?: WaterfallChartColors,
): WaterfallChartResolvedColors => {
  const styles = getComputedStyle(element);

  return {
    series:
      colors?.series && colors.series.length > 0
        ? colors.series.map((color) => resolveColor(styles, color))
        : resolveDefaultSeriesColors(styles),
    axisText: colors?.axisText
      ? resolveColor(styles, colors.axisText)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.axisText)),
    axisLine: colors?.axisLine
      ? resolveColor(styles, colors.axisLine)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.axisLine)),
    grid: colors?.grid
      ? resolveColor(styles, colors.grid)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.grid)),
    tooltipBackground: colors?.tooltipBackground
      ? resolveColor(styles, colors.tooltipBackground)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.tooltipBackground)),
    tooltipText: colors?.tooltipText
      ? resolveColor(styles, colors.tooltipText)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.tooltipText)),
    tooltipBorder: colors?.tooltipBorder
      ? resolveColor(styles, colors.tooltipBorder)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.tooltipBorder)),
  };
};

export interface WaterfallChartPoint {
  readonly value: number;
  readonly start: number;
  readonly end: number;
  readonly change: number;
  readonly isTotal: boolean;
  readonly color: string;
}

export interface WaterfallChartDefinition {
  readonly type: 'waterfall';
  readonly labels: string[];
  readonly points: WaterfallChartPoint[];
  readonly waterfallChartColors: WaterfallChartResolvedColors;
  readonly showDataLabels: boolean;
  readonly showLegend: boolean;
  readonly barWidth?: number;
  readonly barMaxWidth: number;
  readonly chartBackground?: string;
  readonly boldLabels: boolean;
  readonly boldLegends: boolean;
}

const normalizeTotalIndices = (
  totalIndices: number[] | undefined,
  dataLength: number,
): Set<number> => {
  const source = totalIndices ?? (dataLength > 0 ? [0] : []);

  return new Set(
    source.filter((index) => Number.isInteger(index) && index >= 0 && index < dataLength),
  );
};

const getSeriesColor = (
  colors: WaterfallChartResolvedColors,
  index: number,
  fallbackIndex = 0,
): string => {
  const color = colors.series[index] ?? colors.series[fallbackIndex] ?? colors.series[0];

  if (!color) {
    throw new Error('[WaterfallChart] At least one series color is required.');
  }

  return color;
};

const createWaterfallPoints = (
  data: number[],
  colors: WaterfallChartResolvedColors,
  totalIndices: Set<number>,
): WaterfallChartPoint[] => {
  // The compact palette follows the Storybook order: gain, loss, total.
  // Full theme palettes retain the blue, green and red semantic indices.
  const compactPalette = colors.series.length === 3;
  const positiveColor = getSeriesColor(colors, compactPalette ? 0 : 2);
  const negativeColor = getSeriesColor(colors, compactPalette ? 1 : 4);
  const totalColor = getSeriesColor(colors, compactPalette ? 2 : 0);
  let runningTotal = 0;

  return data.map((value, index) => {
    const isTotal = totalIndices.has(index);

    if (isTotal) {
      runningTotal = value;

      return {
        value,
        start: 0,
        end: value,
        change: value,
        isTotal: true,
        color: totalColor,
      };
    }

    const start = runningTotal;
    const end = start + value;

    runningTotal = end;

    return {
      value,
      start,
      end,
      change: value,
      isTotal: false,
      color: value >= 0 ? positiveColor : negativeColor,
    };
  });
};

/** Builds the signed Waterfall definition without mutating normalized data. */
export const createWaterfallChartDefinition = ({
  data,
  colors,
  options,
  element,
}: {
  readonly data: WaterfallChartData;
  readonly element: HTMLElement;
  readonly colors: WaterfallChartResolvedColors;
  readonly options?: WaterfallChartOptions;
}): WaterfallChartDefinition => {
  const totalIndices = normalizeTotalIndices(options?.totalIndices, data.data.length);

  return {
    type: 'waterfall',
    labels: [...data.labels],
    points: createWaterfallPoints(data.data, colors, totalIndices),
    waterfallChartColors: colors,
    showDataLabels: options?.showDataLabels ?? true,
    showLegend: options?.showLegend ?? false,
    ...(options?.barWidth !== undefined ? { barWidth: options.barWidth } : {}),
    barMaxWidth:
      options?.barMaxWidth ?? options?.barWidth ?? WATERFALL_CHART_CONFIG.defaultBarMaxWidth,
    ...(options?.chartBackground !== undefined
      ? { chartBackground: resolveColor(getComputedStyle(element), options.chartBackground) }
      : {}),
    boldLabels: options?.boldLabels ?? false,
    boldLegends: options?.boldLegends ?? false,
  };
};

type TooltipTrigger = 'item' | 'axis' | 'none';

const resolveTooltipTrigger = (value: unknown, fallback: TooltipTrigger): TooltipTrigger =>
  value === 'item' || value === 'axis' || value === 'none' ? value : fallback;

const asTooltip = (value: unknown): TooltipComponentOption =>
  isObject(value) ? (value as TooltipComponentOption) : {};

const asAxisPointer = (value: unknown): AxisPointerOption =>
  isObject(value) ? (value as AxisPointerOption) : {};

const mergeAxisOptions = (
  generatedValue: unknown,
  customValue: unknown,
): Record<string, unknown> => {
  const generatedAxis = asRecord(generatedValue);
  const customAxis = asRecord(customValue);

  const mergeLine = (key: string) => ({
    ...asRecord(generatedAxis[key]),
    ...asRecord(customAxis[key]),
    lineStyle: {
      ...asRecord(asRecord(generatedAxis[key])['lineStyle']),
      ...asRecord(asRecord(customAxis[key])['lineStyle']),
    },
  });

  return {
    ...generatedAxis,
    ...customAxis,
    axisLabel: {
      ...asRecord(generatedAxis['axisLabel']),
      ...asRecord(customAxis['axisLabel']),
    },
    axisLine: mergeLine('axisLine'),
    axisTick: mergeLine('axisTick'),
    splitLine: mergeLine('splitLine'),
  };
};

const getSeriesArray = (value: unknown): BarSeriesOption[] =>
  Array.isArray(value)
    ? value.filter((item): item is BarSeriesOption => isObject(item))
    : isObject(value)
      ? [value as BarSeriesOption]
      : [];

const mergeSeriesItem = (generated: BarSeriesOption, custom: BarSeriesOption): BarSeriesOption => ({
  ...generated,
  ...custom,
  itemStyle: {
    ...generated.itemStyle,
    ...custom.itemStyle,
  },
  label: {
    ...generated.label,
    ...custom.label,
  },
  emphasis: {
    ...generated.emphasis,
    ...custom.emphasis,
    itemStyle: {
      ...generated.emphasis?.itemStyle,
      ...custom.emphasis?.itemStyle,
    },
    label: {
      ...generated.emphasis?.label,
      ...custom.emphasis?.label,
    },
  },
});

/**
 * Preserves the invisible baseline and visible waterfall when applying native
 * series overrides. A single unkeyed series override targets the visible bars.
 */
const mergeSeries = (generatedValue: unknown, customValue: unknown): BarSeriesOption[] => {
  const generated = getSeriesArray(generatedValue);
  const custom = getSeriesArray(customValue);

  if (custom.length === 0) return generated;

  const used = new Set<number>();

  const merged = generated.map((item, index) => {
    const keyedIndex = custom.findIndex((entry) => entry.id !== undefined && entry.id === item.id);
    const positionalIndex = custom.length === 1 ? (index === 1 ? 0 : -1) : index;
    const customIndex =
      keyedIndex >= 0
        ? keyedIndex
        : custom[positionalIndex]?.id === undefined
          ? positionalIndex
          : -1;

    const override = custom[customIndex];

    if (!override || used.has(customIndex)) return item;

    used.add(customIndex);

    return mergeSeriesItem(item, override);
  });

  return [...merged, ...custom.filter((_, index) => !used.has(index))];
};

/**
 * Merges supported Waterfall options and native ECharts overrides.
 *
 * Axis and legend typography, tooltip styles, visible bars and download
 * renderer settings retain their generated defaults unless explicitly supplied.
 */
export const mergeWaterfallChartOptions = (
  generatedOptions: EChartsOption,
  options?: WaterfallChartOptions,
): WaterfallChartOptions => {
  const {
    totalIndices: _totalIndices,
    crosshair = false,
    showLegend,
    showDataLabels: _showDataLabels,
    boldLabels: _boldLabels,
    boldLegends: _boldLegends,
    barWidth: _barWidth,
    barMaxWidth: _barMaxWidth,
    isBoxVisible: _isBoxVisible,
    chartBackground: _chartBackground,
    tooltip,
    legend,
    grid,
    xAxis,
    yAxis,
    series,
    ...rest
  } = options ?? {};

  const generatedTooltip = asTooltip(generatedOptions.tooltip);
  const generatedPointer = asAxisPointer(generatedTooltip.axisPointer);
  const generatedLegend = asRecord(generatedOptions.legend);

  const mergeLegend = (value: unknown) => {
    const customLegend = asRecord(value);

    return {
      ...generatedLegend,
      ...customLegend,
      show:
        showLegend ??
        (typeof customLegend['show'] === 'boolean'
          ? customLegend['show']
          : generatedLegend['show'] === true),
      textStyle: {
        ...asRecord(generatedLegend['textStyle']),
        ...asRecord(customLegend['textStyle']),
      },
    };
  };

  const mergedLegend = Array.isArray(legend) ? legend.map(mergeLegend) : mergeLegend(legend);
  const legendVisible = Array.isArray(mergedLegend)
    ? mergedLegend.some((item) => item.show)
    : mergedLegend.show;

  const mergeTooltip = (value: unknown): TooltipComponentOption => {
    const customTooltip = asTooltip(value);
    const customPointer = asAxisPointer(customTooltip.axisPointer);
    const pointerEnabled =
      crosshair &&
      customTooltip.show !== false &&
      customTooltip.trigger !== 'none' &&
      customPointer.show !== false;

    return {
      ...generatedTooltip,
      ...customTooltip,
      trigger: pointerEnabled
        ? 'axis'
        : resolveTooltipTrigger(
            customTooltip.trigger,
            resolveTooltipTrigger(generatedTooltip.trigger, 'axis'),
          ),
      textStyle: {
        ...generatedTooltip.textStyle,
        ...customTooltip.textStyle,
      },
      axisPointer: {
        ...generatedPointer,
        ...customPointer,
        show: pointerEnabled,
        type: pointerEnabled ? 'cross' : 'none',
        snap: customPointer.snap ?? true,
        lineStyle: {
          ...generatedPointer.lineStyle,
          ...customPointer.lineStyle,
        },
        crossStyle: {
          ...asRecord(asRecord(generatedPointer)['crossStyle']),
          ...asRecord(asRecord(customPointer)['crossStyle']),
        },
        label: {
          ...generatedPointer.label,
          ...customPointer.label,
        },
      },
    };
  };

  return {
    ...generatedOptions,
    ...rest,
    height:
      options?.height ?? `var(--waterfall-chart-height, ${WATERFALL_CHART_CONFIG.defaultHeight})`,
    grid: Array.isArray(grid)
      ? grid
      : {
          ...asRecord(generatedOptions.grid),
          bottom: legendVisible
            ? WATERFALL_CHART_CONFIG.grid.bottom
            : WATERFALL_CHART_CONFIG.grid.bottomWithoutLegend,
          ...asRecord(grid),
        },
    legend: mergedLegend,
    tooltip: Array.isArray(tooltip) ? tooltip.map(mergeTooltip) : mergeTooltip(tooltip),
    xAxis: (Array.isArray(xAxis)
      ? xAxis.map((axis, index) =>
          index === 0 ? mergeAxisOptions(generatedOptions.xAxis, axis) : axis,
        )
      : mergeAxisOptions(generatedOptions.xAxis, xAxis)) as NonNullable<EChartsOption['xAxis']>,
    yAxis: (Array.isArray(yAxis)
      ? yAxis.map((axis, index) =>
          index === 0 ? mergeAxisOptions(generatedOptions.yAxis, axis) : axis,
        )
      : mergeAxisOptions(generatedOptions.yAxis, yAxis)) as NonNullable<EChartsOption['yAxis']>,
    series: mergeSeries(generatedOptions.series, series),
  };
};
