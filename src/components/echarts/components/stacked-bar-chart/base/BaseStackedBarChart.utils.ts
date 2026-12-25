import { isObject, safeTrim } from '@wci-tech/core-ui-premium';
import type { BarSeriesOption, EChartsOption, TooltipComponentOption } from 'echarts';
import type { AxisPointerOption } from 'echarts/types/dist/shared';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';

import type {
  StackedBarChartColors,
  StackedBarChartData,
  StackedBarChartOptions,
  StackedBarChartResolvedColors,
  StackedBarChartSeries,
} from '../StackedBarChart.types';

import { STACKED_BAR_CHART_CONFIG } from './BaseStackedBarChart.constants';

type TooltipTrigger = 'item' | 'axis' | 'none';

export interface StackedBarChartResolvedSeries extends StackedBarChartSeries {
  readonly color: string;
  readonly labelColor: string;
}

export interface StackedBarChartDefinition {
  readonly type: 'stacked-bar';
  readonly labels: string[];
  readonly series: StackedBarChartResolvedSeries[];
  readonly horizontal: boolean;
  readonly stackId: string;
  readonly showLegend: boolean;
  readonly showDataLabels: boolean;
  readonly chartBackground?: string;
  readonly boldLabels: boolean;
  readonly boldLegends: boolean;
  readonly maxBarWidth: number;
  readonly barWidth?: number;
  readonly stackedBarChartColors: StackedBarChartResolvedColors;
}

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const asRecord = (value: unknown): Record<string, unknown> => (isObject(value) ? value : {});

const asTooltip = (value: unknown): TooltipComponentOption =>
  isObject(value) ? (value as TooltipComponentOption) : {};

const asAxisPointer = (value: unknown): AxisPointerOption =>
  isObject(value) ? (value as AxisPointerOption) : {};

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = safeTrim(styles.getPropertyValue(variableName));

  if (!value) {
    throw new Error(`[StackedBarChart] Missing required CSS variable "${variableName}".`);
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

  throw new Error(`[StackedBarChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

/**
 * Resolves semantic colors and series overrides against the chart's CSS tokens.
 *
 * @param element - Chart wrapper element.
 * @param colors - Optional native chart colors.
 * @returns Resolved colors for the ECharts renderer.
 */
export const resolveStackedBarChartColors = (
  element: HTMLElement,
  colors?: StackedBarChartColors,
): StackedBarChartResolvedColors => {
  const styles = getComputedStyle(element);
  const series =
    colors?.series && colors.series.length > 0
      ? colors.series.map((color) => resolveColor(styles, color))
      : resolveDefaultSeriesColors(styles);

  return {
    series,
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

const getSeriesColor = (
  item: StackedBarChartSeries,
  index: number,
  colors: StackedBarChartResolvedColors,
  styles: CSSStyleDeclaration,
): string => {
  if (item.color) return resolveColor(styles, item.color);

  const color = colors.series[index % colors.series.length];

  if (!color) {
    throw new Error('[StackedBarChart] At least one series color is required.');
  }

  return color;
};

const resolveSeries = (
  element: HTMLElement,
  series: StackedBarChartSeries[],
  colors: StackedBarChartResolvedColors,
  resolveLabelColor: (fill: string) => string,
): StackedBarChartResolvedSeries[] => {
  const styles = getComputedStyle(element);

  return series.map((item, index) => {
    const color = getSeriesColor(item, index, colors, styles);

    return {
      ...item,
      color,
      labelColor: resolveLabelColor(color),
    };
  });
};

/**
 * Creates the stacked-bar definition from normalized categorical data.
 * Preserves dataset values and styling while resolving semantic colors.
 *
 * @param config - Chart data, options and resolved color configuration.
 * @returns Stacked-bar definition used by the native option builder.
 */
export const createStackedBarChartDefinition = ({
  element,
  data,
  colors,
  options,
  resolveLabelColor,
}: {
  readonly element: HTMLElement;
  readonly data: StackedBarChartData;
  readonly colors: StackedBarChartResolvedColors;
  readonly options?: StackedBarChartOptions;
  readonly resolveLabelColor: (fill: string) => string;
}): StackedBarChartDefinition => ({
  type: 'stacked-bar',
  labels: [...data.labels],
  series: resolveSeries(element, data.series, colors, resolveLabelColor),
  horizontal: options?.horizontal ?? false,
  stackId: options?.stackId ?? STACKED_BAR_CHART_CONFIG.stackId,
  showLegend: options?.showLegend ?? true,
  showDataLabels: options?.showDataLabels ?? true,
  boldLabels: options?.boldLabels ?? false,
  boldLegends: options?.boldLegends ?? false,
  maxBarWidth: options?.maxBarWidth ?? options?.barWidth ?? STACKED_BAR_CHART_CONFIG.maxBarWidth,
  ...(options?.barWidth !== undefined ? { barWidth: options.barWidth } : {}),
  ...(options?.chartBackground !== undefined
    ? { chartBackground: resolveColor(getComputedStyle(element), options.chartBackground) }
    : {}),
  stackedBarChartColors: colors,
});

const getSeriesArray = (value: unknown): BarSeriesOption[] => {
  if (!Array.isArray(value)) return isObject(value) ? [value as BarSeriesOption] : [];

  return value.filter((item): item is BarSeriesOption => isObject(item));
};

const mergeSeriesItem = (
  generatedItem: BarSeriesOption,
  customItem: BarSeriesOption,
): BarSeriesOption => {
  const data = customItem.data ?? generatedItem.data;

  return {
    ...generatedItem,
    ...customItem,
    itemStyle: {
      ...asRecord(generatedItem.itemStyle),
      ...asRecord(customItem.itemStyle),
    },
    emphasis: {
      ...asRecord(generatedItem.emphasis),
      ...asRecord(customItem.emphasis),
      itemStyle: {
        ...asRecord(asRecord(generatedItem.emphasis)['itemStyle']),
        ...asRecord(asRecord(customItem.emphasis)['itemStyle']),
      },
      label: {
        ...asRecord(asRecord(generatedItem.emphasis)['label']),
        ...asRecord(asRecord(customItem.emphasis)['label']),
      },
    },
    label: {
      ...asRecord(generatedItem.label),
      ...asRecord(customItem.label),
    },
    ...(data !== undefined ? { data } : {}),
  };
};

const mergeSeries = (generatedValue: unknown, customValue: unknown): BarSeriesOption[] => {
  const generatedSeries = getSeriesArray(generatedValue);
  const customSeries = getSeriesArray(customValue);

  if (customSeries.length === 0) return generatedSeries;

  return generatedSeries.map((generatedItem, index) => {
    const customItem = customSeries[index];

    return customItem ? mergeSeriesItem(generatedItem, customItem) : generatedItem;
  });
};

const resolveTooltipTrigger = (value: unknown, fallback: TooltipTrigger): TooltipTrigger =>
  value === 'item' || value === 'axis' || value === 'none' ? value : fallback;

/**
 * Merges native axis overrides without losing generated category values,
 * orientation, label colors, or line styles.
 */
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

/**
 * Merges native ECharts options with the generated stacked-bar configuration.
 *
 * Keeps the common renderer options, merges nested styles, and enables
 * crosshair inspection only when requested and the tooltip is visible.
 *
 * @param generatedOptions - Native options generated from normalized chart data.
 * @param options - Optional shared and engine-specific overrides.
 * @returns Final native renderer options.
 */
export const mergeStackedBarChartOptions = (
  generatedOptions: EChartsOption,
  options?: StackedBarChartOptions,
): StackedBarChartOptions => {
  const {
    horizontal: _horizontal,
    stackId: _stackId,
    showLegend,
    boldLabels: _boldLabels,
    boldLegends: _boldLegends,
    barWidth: _barWidth,
    maxBarWidth: _maxBarWidth,
    showDataLabels: _showDataLabels,
    crosshair = false,
    isBoxVisible: _isBoxVisible,
    chartBackground: _chartBackground,
    tooltip,
    legend,
    grid,
    series,
    xAxis,
    yAxis,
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
          : generatedLegend['show'] !== false),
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
      options?.height ??
      `var(--stacked-bar-chart-height, ${STACKED_BAR_CHART_CONFIG.defaultHeight})`,
    grid: Array.isArray(grid)
      ? grid
      : {
          ...asRecord(generatedOptions.grid),
          bottom: legendVisible
            ? STACKED_BAR_CHART_CONFIG.grid.vertical.bottom
            : STACKED_BAR_CHART_CONFIG.grid.bottomWithoutLegend,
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
