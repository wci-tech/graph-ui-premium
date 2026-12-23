import { isObject, safeTrim } from '@wci-tech/core-ui-premium';
import type { EChartsOption, SeriesOption, TooltipComponentOption } from 'echarts';
import type { AxisPointerOption } from 'echarts/types/dist/shared';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  StackedAreaChartAppearance,
  StackedAreaChartColors,
  StackedAreaChartData,
  StackedAreaChartOptions,
  StackedAreaChartResolvedColors,
  StackedAreaChartSeries,
} from '@/components/echarts/components/stacked-area-chart/StackedAreaChart.types';

import { STACKED_AREA_CHART_CONFIG } from './BaseStackedAreaChart.constants';

export interface StackedAreaChartResolvedSeries extends StackedAreaChartSeries {
  readonly color: string;
  readonly pointColor: string;
}

export interface StackedAreaChartDefinition {
  readonly type: 'stacked-area';
  readonly labels: string[];
  readonly series: StackedAreaChartResolvedSeries[];
  readonly appearance: StackedAreaChartAppearance;
  readonly stackedAreaChartColors: StackedAreaChartResolvedColors;
  readonly fillOpacity?: number;
  readonly chartBackground?: string;
}

type TooltipTrigger = 'item' | 'axis' | 'none';

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const asRecord = (value: unknown): Record<string, unknown> => (isObject(value) ? value : {});

const asTooltip = (value: unknown): TooltipComponentOption =>
  isObject(value) ? (value as TooltipComponentOption) : {};

const asAxisPointer = (value: unknown): AxisPointerOption =>
  isObject(value) ? (value as AxisPointerOption) : {};

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = safeTrim(styles.getPropertyValue(variableName));

  if (!value) {
    throw new Error(`[StackedAreaChart] Missing required CSS variable "${variableName}".`);
  }

  return value;
};

const resolveColor = (styles: CSSStyleDeclaration, color: string): string => {
  const normalizedColor = safeTrim(color);
  const match = normalizedColor.match(CSS_VARIABLE_PATTERN);

  if (!match) {
    return normalizedColor;
  }

  const variableName = match[1];

  if (!variableName) {
    return normalizedColor;
  }

  const resolvedColor = safeTrim(styles.getPropertyValue(variableName));

  if (resolvedColor) {
    return resolveColor(styles, resolvedColor);
  }

  const fallback = safeTrim(match[2]);

  if (fallback) {
    return resolveColor(styles, fallback);
  }

  throw new Error(`[StackedAreaChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

export const resolveStackedAreaChartColors = (
  element: HTMLElement,
  colors?: StackedAreaChartColors,
): StackedAreaChartResolvedColors => {
  const styles = getComputedStyle(element);

  const series =
    colors?.series && colors.series.length > 0
      ? colors.series.map((color) => resolveColor(styles, color))
      : resolveDefaultSeriesColors(styles);

  return {
    series,
    axisText: resolveColor(
      styles,
      colors?.axisText ?? resolveCssVariable(styles, CHART_TOKEN_VARIABLES.axisText),
    ),
    axisLine: resolveColor(
      styles,
      colors?.axisLine ?? resolveCssVariable(styles, CHART_TOKEN_VARIABLES.axisLine),
    ),
    grid: resolveColor(
      styles,
      colors?.grid ?? resolveCssVariable(styles, CHART_TOKEN_VARIABLES.grid),
    ),
    tooltipBackground: resolveColor(
      styles,
      colors?.tooltipBackground ??
        resolveCssVariable(styles, CHART_TOKEN_VARIABLES.tooltipBackground),
    ),
    tooltipText: resolveColor(
      styles,
      colors?.tooltipText ?? resolveCssVariable(styles, CHART_TOKEN_VARIABLES.tooltipText),
    ),
    tooltipBorder: resolveColor(
      styles,
      colors?.tooltipBorder ?? resolveCssVariable(styles, CHART_TOKEN_VARIABLES.tooltipBorder),
    ),
  };
};

const getSeriesColor = (
  item: StackedAreaChartSeries,
  index: number,
  colors: StackedAreaChartResolvedColors,
  styles: CSSStyleDeclaration,
): string => {
  if (item.color) {
    return resolveColor(styles, item.color);
  }

  const color = colors.series[index % colors.series.length];

  if (!color) {
    throw new Error('[StackedAreaChart] At least one series color is required.');
  }

  return color;
};

const resolveSeries = (
  element: HTMLElement,
  series: StackedAreaChartSeries[],
  colors: StackedAreaChartResolvedColors,
): StackedAreaChartResolvedSeries[] => {
  const styles = getComputedStyle(element);

  return series.map((item, index) => {
    const color = getSeriesColor(item, index, colors, styles);
    const pointColor = item.pointColor ? resolveColor(styles, item.pointColor) : color;

    return {
      ...item,
      color,
      pointColor,
    };
  });
};

export const createStackedAreaChartDefinition = ({
  element,
  data,
  colors,
  appearance,
  options,
}: {
  readonly element: HTMLElement;
  readonly data: StackedAreaChartData;
  readonly colors: StackedAreaChartResolvedColors;
  readonly appearance: StackedAreaChartAppearance;
  readonly options?: StackedAreaChartOptions;
}): StackedAreaChartDefinition => ({
  type: 'stacked-area',
  labels: [...data.labels],
  series: resolveSeries(element, data.series, colors),
  appearance,
  stackedAreaChartColors: colors,
  ...(options?.fillOpacity !== undefined ? { fillOpacity: options.fillOpacity } : {}),
  ...(options?.chartBackground !== undefined
    ? { chartBackground: resolveColor(getComputedStyle(element), options.chartBackground) }
    : {}),
});

const resolveTooltipTrigger = (value: unknown, fallback: TooltipTrigger): TooltipTrigger =>
  value === 'item' || value === 'axis' || value === 'none' ? value : fallback;

const mergeRecord = (generatedValue: unknown, customValue: unknown): Record<string, unknown> => ({
  ...asRecord(generatedValue),
  ...asRecord(customValue),
});

const mergeEmphasis = (generatedValue: unknown, customValue: unknown): Record<string, unknown> => {
  const generatedEmphasis = asRecord(generatedValue);
  const customEmphasis = asRecord(customValue);

  return {
    ...generatedEmphasis,
    ...customEmphasis,
    itemStyle: mergeRecord(generatedEmphasis['itemStyle'], customEmphasis['itemStyle']),
    lineStyle: mergeRecord(generatedEmphasis['lineStyle'], customEmphasis['lineStyle']),
    areaStyle: mergeRecord(generatedEmphasis['areaStyle'], customEmphasis['areaStyle']),
  };
};

const mergeSeries = (
  generatedValue: EChartsOption['series'],
  customValue: EChartsOption['series'],
): EChartsOption['series'] => {
  if (customValue === undefined) return generatedValue;

  const generatedSeries = Array.isArray(generatedValue)
    ? generatedValue
    : generatedValue
      ? [generatedValue]
      : [];
  const customSeries = Array.isArray(customValue) ? customValue : [customValue];

  // Merge partial native styles by index without replacing normalized series data.
  return customSeries
    .map((customItem, index) => {
      const generatedItem = generatedSeries[index];

      if (
        !generatedItem ||
        (customItem.type !== undefined && customItem.type !== generatedItem.type)
      ) {
        return customItem;
      }

      const base = asRecord(generatedItem);
      const custom = asRecord(customItem);

      return {
        ...base,
        ...custom,
        areaStyle: mergeRecord(base['areaStyle'], custom['areaStyle']),
        lineStyle: mergeRecord(base['lineStyle'], custom['lineStyle']),
        itemStyle: mergeRecord(base['itemStyle'], custom['itemStyle']),
        emphasis: mergeEmphasis(base['emphasis'], custom['emphasis']),
      } as SeriesOption;
    })
    .concat(generatedSeries.slice(customSeries.length));
};

const mergeAxisOptions = (
  generatedValue: unknown,
  customValue: unknown,
  boldLabels?: boolean,
): Record<string, unknown> => {
  const generatedAxis = asRecord(generatedValue);
  const customAxis = asRecord(customValue);
  const mergeLine = (key: string) => ({
    ...mergeRecord(generatedAxis[key], customAxis[key]),
    lineStyle: mergeRecord(
      asRecord(generatedAxis[key])['lineStyle'],
      asRecord(customAxis[key])['lineStyle'],
    ),
  });

  return {
    ...generatedAxis,
    ...customAxis,
    axisLabel: {
      ...asRecord(generatedAxis['axisLabel']),
      ...(boldLabels !== undefined ? { fontWeight: boldLabels ? 'bold' : 'normal' } : {}),
      ...asRecord(customAxis['axisLabel']),
    },
    axisLine: mergeLine('axisLine'),
    axisTick: mergeLine('axisTick'),
    splitLine: mergeLine('splitLine'),
  };
};

export const mergeStackedAreaChartOptions = (
  generatedOptions: EChartsOption,
  options?: StackedAreaChartOptions,
): StackedAreaChartOptions => {
  const {
    crosshair = false,
    showLegend,
    boldLabels,
    boldLegends,
    fillOpacity: _fillOpacity,
    chartBackground: _chartBackground,
    tooltip,
    legend,
    grid,
    series,
    xAxis,
    yAxis,
    ...remainingOptions
  } = options ?? {};

  const generatedTooltip = asTooltip(generatedOptions.tooltip);
  const generatedAxisPointer = asAxisPointer(generatedTooltip.axisPointer);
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
        ...(boldLegends !== undefined
          ? { fontWeight: boldLegends ? ('bold' as const) : ('normal' as const) }
          : {}),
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
    const customAxisPointer = asAxisPointer(customTooltip.axisPointer);
    const pointerEnabled =
      crosshair &&
      customTooltip.show !== false &&
      customTooltip.trigger !== 'none' &&
      customAxisPointer.show !== false;

    return {
      ...generatedTooltip,
      ...customTooltip,
      trigger: pointerEnabled
        ? 'axis'
        : resolveTooltipTrigger(customTooltip.trigger, generatedTooltip.trigger ?? 'axis'),
      textStyle: {
        ...generatedTooltip.textStyle,
        ...customTooltip.textStyle,
      },
      axisPointer: {
        ...generatedAxisPointer,
        ...customAxisPointer,
        show: pointerEnabled,
        type: pointerEnabled ? 'cross' : 'none',
        snap: customAxisPointer.snap ?? true,
        lineStyle: {
          ...generatedAxisPointer.lineStyle,
          ...customAxisPointer.lineStyle,
        },
        crossStyle: {
          ...asRecord(asRecord(generatedAxisPointer)['crossStyle']),
          ...asRecord(asRecord(customAxisPointer)['crossStyle']),
        },
        label: {
          ...generatedAxisPointer.label,
          ...customAxisPointer.label,
        },
      },
    };
  };

  const resolvedSeries = mergeSeries(generatedOptions.series, series);

  return {
    ...generatedOptions,
    ...remainingOptions,
    height:
      options?.height ??
      `var(--stacked-area-chart-height, ${STACKED_AREA_CHART_CONFIG.defaultHeight})`,
    grid: Array.isArray(grid)
      ? grid
      : {
          ...asRecord(generatedOptions.grid),
          top: legendVisible
            ? STACKED_AREA_CHART_CONFIG.grid.top
            : STACKED_AREA_CHART_CONFIG.grid.topWithoutLegend,
          ...asRecord(grid),
        },
    legend: mergedLegend,
    tooltip: Array.isArray(tooltip) ? tooltip.map(mergeTooltip) : mergeTooltip(tooltip),
    xAxis: (Array.isArray(xAxis)
      ? xAxis.map((axis, index) =>
          index === 0 ? mergeAxisOptions(generatedOptions.xAxis, axis, boldLabels) : axis,
        )
      : mergeAxisOptions(generatedOptions.xAxis, xAxis, boldLabels)) as NonNullable<
      EChartsOption['xAxis']
    >,
    yAxis: (Array.isArray(yAxis)
      ? yAxis.map((axis, index) =>
          index === 0 ? mergeAxisOptions(generatedOptions.yAxis, axis, boldLabels) : axis,
        )
      : mergeAxisOptions(generatedOptions.yAxis, yAxis, boldLabels)) as NonNullable<
      EChartsOption['yAxis']
    >,
    ...(resolvedSeries !== undefined ? { series: resolvedSeries } : {}),
  };
};
