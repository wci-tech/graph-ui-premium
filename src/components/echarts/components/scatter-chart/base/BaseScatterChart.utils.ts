import { isObject, safeTrim } from '@wci-tech/core-ui-premium';
import type { EChartsOption, SeriesOption } from 'echarts';
import type { TooltipOption } from 'echarts/types/dist/shared';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type { EChartsDefinition } from '@/components/echarts/ECharts.types';

import type {
  ScatterChartColors,
  ScatterChartData,
  ScatterChartOptions,
  ScatterChartResolvedColors,
  ScatterChartSeries,
} from '../ScatterChart.types';

import { SCATTER_CHART_CONFIG } from './BaseScatterChart.constants';

export type ScatterChartResolvedSeries = {
  readonly label: string;
  readonly data: [number, number][];
  readonly color: string;
  readonly pointColor: string;
  readonly pointRadius: number;
  readonly pointHoverRadius: number;
  readonly borderWidth: number;
};

export type ScatterChartDefinition = Omit<EChartsDefinition, 'type' | 'series'> & {
  readonly type: 'scatter';
  readonly series: ScatterChartResolvedSeries[];
  readonly scatterChartColors: ScatterChartResolvedColors;
  readonly chartBackground?: string;
};

type TooltipTrigger = NonNullable<TooltipOption['trigger']>;
type TooltipAxisPointer = NonNullable<TooltipOption['axisPointer']>;
type AxisPointerType = NonNullable<TooltipAxisPointer['type']>;

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const asRecord = (value: unknown): Record<string, unknown> => (isObject(value) ? value : {});

const asTooltip = (value: unknown): TooltipOption =>
  isObject(value) ? (value as TooltipOption) : {};

const asAxisPointer = (value: unknown): TooltipAxisPointer =>
  isObject(value) ? (value as TooltipAxisPointer) : {};

/**
 * Resolves a CSS custom property from the Scatter Chart root element.
 *
 * @param styles - Computed Scatter Chart styles.
 * @param variableName - CSS variable name.
 * @returns Resolved CSS variable value.
 */
const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = safeTrim(styles.getPropertyValue(variableName));

  if (!value) {
    throw new Error(`[ScatterChart] Missing required CSS variable "${variableName}".`);
  }

  return value;
};

/**
 * Resolves a color or CSS variable expression into an ECharts-safe color.
 *
 * @param styles - Computed Scatter Chart styles.
 * @param color - Color value or CSS variable expression.
 * @returns Resolved color.
 */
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

  throw new Error(`[ScatterChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

/**
 * Resolves Scatter Chart colors from consumer overrides and shared chart tokens.
 *
 * Precedence:
 * colors prop -> shared WCI chart CSS variables.
 *
 * @param element - Scatter Chart root element.
 * @param colors - Optional consumer color overrides.
 * @returns Fully resolved Scatter Chart colors.
 */
export const resolveScatterChartColors = (
  element: HTMLElement,
  colors?: ScatterChartColors,
): ScatterChartResolvedColors => {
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

/**
 * Resolves the final Scatter Chart series color.
 *
 * Precedence:
 * series color -> resolved shared series palette.
 *
 * @param item - Scatter Chart series.
 * @param index - Series index.
 * @param colors - Resolved Scatter Chart colors.
 * @param styles - Computed Scatter Chart styles.
 * @returns Resolved series color.
 */
const getSeriesColor = (
  item: ScatterChartSeries,
  index: number,
  colors: ScatterChartResolvedColors,
  styles: CSSStyleDeclaration,
): string => {
  if (item.color) {
    return resolveColor(styles, item.color);
  }

  const color = colors.series[index % colors.series.length];

  if (!color) {
    throw new Error('[ScatterChart] At least one series color is required.');
  }

  return color;
};

/**
 * Resolves Scatter Chart series into the normalized ECharts Scatter format.
 *
 * @param element - Scatter Chart root element.
 * @param series - Scatter Chart series.
 * @param colors - Resolved Scatter Chart colors.
 * @returns Resolved Scatter Chart series.
 */
const resolveSeries = (
  element: HTMLElement,
  series: ScatterChartSeries[],
  colors: ScatterChartResolvedColors,
  options?: ScatterChartOptions,
): ScatterChartResolvedSeries[] => {
  const styles = getComputedStyle(element);

  return series.map((item, index) => {
    const color = getSeriesColor(item, index, colors, styles);
    const pointRadius = Math.max(
      0,
      item.pointRadius ?? options?.pointRadius ?? SCATTER_CHART_CONFIG.pointRadius,
    );
    const pointHoverRadius = Math.max(
      0,
      item.pointHoverRadius ??
        options?.pointHoverRadius ??
        Math.max(pointRadius, SCATTER_CHART_CONFIG.pointHoverRadius),
    );

    return {
      label: item.label,
      data: item.data.map(([x, y]): [number, number] => [x, y]),
      color,
      pointColor: item.pointColor ? resolveColor(styles, item.pointColor) : color,
      pointRadius,
      pointHoverRadius: pointRadius === 0 ? 0 : pointHoverRadius,
      borderWidth: Math.max(0, item.borderWidth ?? SCATTER_CHART_CONFIG.pointBorderWidth),
    };
  });
};

/**
 * Creates the normalized Scatter Chart definition consumed by the common
 * ECharts configuration dispatcher.
 *
 * @param element - Scatter Chart root element.
 * @param data - Scatter Chart data.
 * @param colors - Resolved Scatter Chart colors.
 * @returns Normalized Scatter Chart definition.
 */
export const createScatterChartDefinition = ({
  element,
  data,
  colors,
  options,
}: {
  readonly element: HTMLElement;
  readonly data: ScatterChartData;
  readonly colors: ScatterChartResolvedColors;
  readonly options?: ScatterChartOptions;
}): ScatterChartDefinition => ({
  type: 'scatter',
  series: resolveSeries(element, data.series, colors, options),
  scatterChartColors: colors,
  ...(options?.chartBackground !== undefined
    ? { chartBackground: resolveColor(getComputedStyle(element), options.chartBackground) }
    : {}),
});

const resolveTooltipTrigger = (value: unknown, fallback: TooltipTrigger): TooltipTrigger =>
  value === 'item' || value === 'axis' || value === 'none' ? value : fallback;

const resolveAxisPointerType = (value: unknown, fallback: AxisPointerType): AxisPointerType =>
  value === 'line' || value === 'shadow' || value === 'cross' || value === 'none'
    ? value
    : fallback;

const mergeRecord = (base: unknown, override: unknown): Record<string, unknown> => ({
  ...asRecord(base),
  ...asRecord(override),
});

const mergeAxis = (base: unknown, override: unknown, boldLabels: boolean | undefined) => {
  const baseAxis = asRecord(base);
  const customAxis = asRecord(override);
  const mergeLine = (key: string) => ({
    ...mergeRecord(baseAxis[key], customAxis[key]),
    lineStyle: mergeRecord(
      asRecord(baseAxis[key])['lineStyle'],
      asRecord(customAxis[key])['lineStyle'],
    ),
  });

  return {
    ...baseAxis,
    ...customAxis,
    axisLabel: {
      ...asRecord(baseAxis['axisLabel']),
      ...(boldLabels !== undefined ? { fontWeight: boldLabels ? 'bold' : 'normal' } : {}),
      ...asRecord(customAxis['axisLabel']),
    },
    axisLine: mergeLine('axisLine'),
    axisTick: mergeLine('axisTick'),
    splitLine: mergeLine('splitLine'),
  };
};

/**
 * Merges native series style overrides without discarding normalized data.
 * Explicit native data and extra series remain supported.
 */
const mergeSeries = (
  generated: EChartsOption['series'],
  override: EChartsOption['series'],
): EChartsOption['series'] => {
  if (override === undefined) return generated;

  const baseItems = Array.isArray(generated) ? generated : generated ? [generated] : [];
  const overrides = Array.isArray(override) ? override : [override];

  if (overrides.length === 0) return overrides;

  return overrides
    .map((item, index) => {
      const base = baseItems[index];
      if (!base) return item;

      const baseRecord = asRecord(base);
      const customRecord = asRecord(item);

      return {
        ...baseRecord,
        ...customRecord,
        itemStyle: mergeRecord(baseRecord['itemStyle'], customRecord['itemStyle']),
        emphasis: {
          ...mergeRecord(baseRecord['emphasis'], customRecord['emphasis']),
          itemStyle: mergeRecord(
            asRecord(baseRecord['emphasis'])['itemStyle'],
            asRecord(customRecord['emphasis'])['itemStyle'],
          ),
        },
      } as SeriesOption;
    })
    .concat(baseItems.slice(overrides.length));
};

/**
 * Merge shared Scatter options and native overrides without losing token-based
 * colors, tooltip formatting or animation settings.
 */
export const mergeScatterChartOptions = (
  generatedOptions: EChartsOption,
  options?: ScatterChartOptions,
): ScatterChartOptions => {
  const {
    crosshair = false,
    showLegend,
    boldLabels,
    boldLegends,
    isBoxVisible: _isBoxVisible,
    chartBackground: _chartBackground,
    pointRadius: _pointRadius,
    pointHoverRadius: _pointHoverRadius,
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

  const mergeTooltip = (value: unknown): TooltipOption => {
    const customTooltip = asTooltip(value);
    const customPointer = asAxisPointer(customTooltip.axisPointer);

    return {
      ...generatedTooltip,
      ...customTooltip,
      trigger:
        crosshair && customTooltip.trigger !== 'none'
          ? 'axis'
          : resolveTooltipTrigger(customTooltip.trigger, generatedTooltip.trigger ?? 'item'),
      textStyle: {
        ...generatedTooltip.textStyle,
        ...customTooltip.textStyle,
      },
      axisPointer: {
        ...generatedPointer,
        ...customPointer,
        show: crosshair,
        type: crosshair
          ? 'cross'
          : customPointer.type === 'cross'
            ? 'none'
            : resolveAxisPointerType(customPointer.type, 'none'),
        snap: customPointer.snap ?? crosshair,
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

  const resolvedSeries = mergeSeries(generatedOptions.series, series);

  return {
    ...generatedOptions,
    ...rest,
    height: options?.height ?? `var(--scatter-chart-height, ${SCATTER_CHART_CONFIG.defaultHeight})`,
    grid: Array.isArray(grid)
      ? grid
      : {
          ...asRecord(generatedOptions.grid),
          bottom: legendVisible
            ? SCATTER_CHART_CONFIG.grid.bottom
            : SCATTER_CHART_CONFIG.grid.bottomWithoutLegend,
          ...asRecord(grid),
        },
    legend: mergedLegend,
    xAxis: (Array.isArray(xAxis)
      ? xAxis.map((axis, index) =>
          index === 0 ? mergeAxis(generatedOptions.xAxis, axis, boldLabels) : axis,
        )
      : mergeAxis(generatedOptions.xAxis, xAxis, boldLabels)) as NonNullable<
      EChartsOption['xAxis']
    >,
    yAxis: (Array.isArray(yAxis)
      ? yAxis.map((axis, index) =>
          index === 0 ? mergeAxis(generatedOptions.yAxis, axis, boldLabels) : axis,
        )
      : mergeAxis(generatedOptions.yAxis, yAxis, boldLabels)) as NonNullable<
      EChartsOption['yAxis']
    >,
    tooltip: (Array.isArray(tooltip)
      ? tooltip.map(mergeTooltip)
      : mergeTooltip(tooltip)) as NonNullable<EChartsOption['tooltip']>,
    axisPointer: {
      ...asRecord(generatedOptions.axisPointer),
      ...asRecord(axisPointer),
      show: crosshair,
    },
    ...(resolvedSeries !== undefined ? { series: resolvedSeries } : {}),
  };
};
