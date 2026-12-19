import { isObject, safeTrim } from '@wci-tech/core-ui-premium';
import type { EChartsOption, SeriesOption, TooltipComponentOption } from 'echarts';
import type { AxisPointerOption } from 'echarts/types/dist/shared';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';

import type {
  LineChartAppearance,
  LineChartColors,
  LineChartData,
  LineChartOptions,
  LineChartResolvedColors,
  LineChartSeries,
} from '../LineChart.types';

import { LINE_CHART_CONFIG } from './BaseLineChart.constants';

export interface LineChartResolvedSeries extends LineChartSeries {
  readonly color: string;
  readonly pointColor: string;
}

export interface LineChartDefinition {
  readonly type: 'line';
  readonly labels: string[];
  readonly series: LineChartResolvedSeries[];
  readonly appearance: LineChartAppearance;
  readonly lineChartColors: LineChartResolvedColors;
  readonly crosshair: boolean;
  readonly showLegend: boolean;
  readonly boldLabels: boolean;
  readonly boldLegends: boolean;
  readonly fontSize?: { readonly x?: number; readonly y?: number };
  readonly chartBackground?: string;
}

type TooltipTrigger = 'item' | 'axis' | 'none';
type AxisPointerType = 'line' | 'shadow' | 'none' | 'cross';

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const asRecord = (value: unknown): Record<string, unknown> => (isObject(value) ? value : {});

const asTooltip = (value: unknown): TooltipComponentOption =>
  isObject(value) ? (value as TooltipComponentOption) : {};

const asAxisPointer = (value: unknown): AxisPointerOption =>
  isObject(value) ? (value as AxisPointerOption) : {};

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = safeTrim(styles.getPropertyValue(variableName));

  if (!value) {
    throw new Error(`[LineChart] Missing required CSS variable "${variableName}".`);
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

  if (resolvedColor) {
    return resolveColor(styles, resolvedColor);
  }

  const fallback = safeTrim(match[2]);

  if (fallback) {
    return resolveColor(styles, fallback);
  }

  throw new Error(`[LineChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): readonly string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

export const resolveLineChartColors = (
  element: HTMLElement,
  colors?: LineChartColors,
): LineChartResolvedColors => {
  const styles = getComputedStyle(element);

  return {
    series: colors?.series?.length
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

const getSeriesColor = (
  item: LineChartSeries,
  index: number,
  colors: LineChartResolvedColors,
  styles: CSSStyleDeclaration,
): string => {
  if (item.color) return resolveColor(styles, item.color);

  const color = colors.series[index % colors.series.length];

  if (!color) {
    throw new Error('[LineChart] At least one series color is required.');
  }

  return color;
};

const resolveSeries = (
  element: HTMLElement,
  series: LineChartSeries[],
  colors: LineChartResolvedColors,
): LineChartResolvedSeries[] => {
  const styles = getComputedStyle(element);

  return series.map((item, index) => {
    const color = getSeriesColor(item, index, colors, styles);

    return {
      ...item,
      color,
      pointColor: item.pointColor ? resolveColor(styles, item.pointColor) : color,
    };
  });
};

export const createLineChartDefinition = ({
  element,
  data,
  colors,
  appearance,
  options,
}: {
  readonly element: HTMLElement;
  readonly data: LineChartData;
  readonly colors: LineChartResolvedColors;
  readonly appearance: LineChartAppearance;
  readonly options?: LineChartOptions;
}): LineChartDefinition => ({
  type: 'line',
  labels: Array.from(data.labels),
  series: resolveSeries(element, data.series, colors),
  appearance,
  lineChartColors: colors,
  crosshair: options?.crosshair ?? false,
  showLegend: options?.showLegend ?? false,
  boldLabels: options?.boldLabels ?? false,
  boldLegends: options?.boldLegends ?? false,
  ...(options?.fontSize !== undefined ? { fontSize: options.fontSize } : {}),
  ...(options?.chartBackground !== undefined
    ? { chartBackground: resolveColor(getComputedStyle(element), options.chartBackground) }
    : {}),
});

const mergeRecord = (baseValue: unknown, overrideValue: unknown): Record<string, unknown> => ({
  ...asRecord(baseValue),
  ...asRecord(overrideValue),
});

const mergeSeriesItem = (baseItem: unknown, overrideItem: unknown): SeriesOption => {
  const baseRecord = asRecord(baseItem);
  const overrideRecord = asRecord(overrideItem);

  return {
    ...baseRecord,
    ...overrideRecord,
    itemStyle: mergeRecord(baseRecord['itemStyle'], overrideRecord['itemStyle']),
    lineStyle: mergeRecord(baseRecord['lineStyle'], overrideRecord['lineStyle']),
    label: mergeRecord(baseRecord['label'], overrideRecord['label']),
    emphasis: mergeRecord(baseRecord['emphasis'], overrideRecord['emphasis']),
  } as SeriesOption;
};

const mergeSeries = (
  generatedSeries: EChartsOption['series'],
  overrideSeries: unknown,
): EChartsOption['series'] => {
  if (!Array.isArray(overrideSeries)) return generatedSeries;

  const baseSeries = Array.isArray(generatedSeries) ? generatedSeries : [];

  return baseSeries.map((baseItem, index) => {
    const overrideItem = overrideSeries[index];

    return overrideItem === undefined ? baseItem : mergeSeriesItem(baseItem, overrideItem);
  });
};

const resolveTooltipTrigger = (value: unknown, fallback: TooltipTrigger): TooltipTrigger =>
  value === 'item' || value === 'axis' || value === 'none' ? value : fallback;

const resolveAxisPointerType = (value: unknown, fallback: AxisPointerType): AxisPointerType =>
  value === 'line' || value === 'shadow' || value === 'none' || value === 'cross'
    ? value
    : fallback;

const mergeAxis = (baseValue: unknown, overrideValue: unknown): Record<string, unknown> => {
  const base = asRecord(baseValue);
  const override = asRecord(overrideValue);
  const mergeLineStyle = (key: string) => ({
    ...mergeRecord(base[key], override[key]),
    lineStyle: mergeRecord(asRecord(base[key])['lineStyle'], asRecord(override[key])['lineStyle']),
  });

  return {
    ...base,
    ...override,
    axisLabel: mergeRecord(base['axisLabel'], override['axisLabel']),
    axisLine: mergeLineStyle('axisLine'),
    axisTick: mergeLineStyle('axisTick'),
    splitLine: mergeLineStyle('splitLine'),
    ...(base['axisPointer'] !== undefined || override['axisPointer'] !== undefined
      ? { axisPointer: mergeRecord(base['axisPointer'], override['axisPointer']) }
      : {}),
  };
};

export const mergeLineChartOptions = (
  generatedOptions: EChartsOption,
  options?: LineChartOptions,
): LineChartOptions => {
  const {
    crosshair = asRecord(generatedOptions.axisPointer)['show'] === true,
    showLegend,
    boldLabels: _boldLabels,
    boldLegends: _boldLegends,
    isBoxVisible: _isBoxVisible,
    fontSize: _fontSize,
    chartBackground: _chartBackground,
    tooltip,
    legend,
    grid,
    xAxis,
    yAxis,
    axisPointer,
    series,
    ...rest
  } = options ?? {};

  const generatedTooltip = asTooltip(generatedOptions.tooltip);
  const customTooltip = asTooltip(tooltip);
  const generatedTooltipPointer = asAxisPointer(generatedTooltip.axisPointer);
  const customTooltipPointer = asAxisPointer(customTooltip.axisPointer);
  const customPointerType = resolveAxisPointerType(customTooltipPointer.type, 'none');
  const generatedAxisPointer = asAxisPointer(generatedOptions.axisPointer);
  const customAxisPointer = asAxisPointer(axisPointer);
  const generatedLegend = asRecord(generatedOptions.legend);
  const mergeLegend = (value: unknown, defaultVisible: boolean) => {
    const customLegend = asRecord(value);

    return {
      ...generatedLegend,
      ...customLegend,
      show:
        showLegend ??
        (typeof customLegend['show'] === 'boolean' ? customLegend['show'] : defaultVisible),
      textStyle: mergeRecord(generatedLegend['textStyle'], customLegend['textStyle']),
    };
  };
  const resolvedLegend = Array.isArray(legend)
    ? legend.map((item) => mergeLegend(item, true))
    : mergeLegend(legend, generatedLegend['show'] === true);
  const legendVisible = Array.isArray(resolvedLegend)
    ? resolvedLegend.some((item) => item.show)
    : resolvedLegend.show;

  const mergedOptions: LineChartOptions = {
    ...generatedOptions,
    ...rest,
    height: options?.height ?? `var(--line-chart-height, ${LINE_CHART_CONFIG.defaultHeight})`,
    grid: Array.isArray(grid)
      ? grid
      : {
          ...asRecord(generatedOptions.grid),
          top: legendVisible ? LINE_CHART_CONFIG.grid.top : LINE_CHART_CONFIG.grid.topWithoutLegend,
          ...asRecord(grid),
        },
    xAxis: Array.isArray(xAxis)
      ? xAxis.map((axis, index) => (index === 0 ? mergeAxis(generatedOptions.xAxis, axis) : axis))
      : mergeAxis(generatedOptions.xAxis, xAxis),
    yAxis: Array.isArray(yAxis)
      ? yAxis.map((axis, index) => (index === 0 ? mergeAxis(generatedOptions.yAxis, axis) : axis))
      : mergeAxis(generatedOptions.yAxis, yAxis),
    legend: resolvedLegend,
    tooltip: {
      ...generatedTooltip,
      ...customTooltip,
      trigger: crosshair ? 'axis' : resolveTooltipTrigger(customTooltip.trigger, 'item'),
      textStyle: {
        ...generatedTooltip.textStyle,
        ...customTooltip.textStyle,
      },
      axisPointer: {
        ...generatedTooltipPointer,
        ...customTooltipPointer,
        show: crosshair,
        type: crosshair ? 'cross' : customPointerType === 'cross' ? 'none' : customPointerType,
        snap: customTooltipPointer.snap ?? true,
        lineStyle: {
          ...generatedTooltipPointer.lineStyle,
          ...customTooltipPointer.lineStyle,
        },
        crossStyle: mergeRecord(
          asRecord(generatedTooltipPointer)['crossStyle'],
          asRecord(customTooltipPointer)['crossStyle'],
        ),
        label: {
          ...generatedTooltipPointer.label,
          ...customTooltipPointer.label,
        },
      },
    },
    axisPointer: {
      ...generatedAxisPointer,
      ...customAxisPointer,
      show: crosshair,
    },
  };

  const mergedSeries = mergeSeries(generatedOptions.series, series);

  if (mergedSeries !== undefined) {
    mergedOptions.series = mergedSeries;
  }

  return mergedOptions;
};
