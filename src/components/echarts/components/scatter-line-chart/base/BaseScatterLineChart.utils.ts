import { isObject, safeTrim } from '@wci-tech/core-ui-premium';
import type { EChartsOption, SeriesOption, TooltipComponentOption } from 'echarts';
import type { AxisPointerOption } from 'echarts/types/dist/shared';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';

import type {
  ScatterLineChartAppearance,
  ScatterLineChartColors,
  ScatterLineChartData,
  ScatterLineChartOptions,
  ScatterLineChartSeries,
} from '../ScatterLineChart.types';

import { SCATTER_LINE_CHART_CONFIG } from './BaseScatterLineChart.constants';

export interface ScatterLineChartResolvedColors {
  readonly series: string[];
  readonly axisText: string;
  readonly axisLine: string;
  readonly grid: string;
  readonly tooltipBackground: string;
  readonly tooltipText: string;
  readonly tooltipBorder: string;
}

export interface ScatterLineChartResolvedSeries extends ScatterLineChartSeries {
  readonly color: string;
  readonly pointColor: string;
  readonly pointRadius: number;
  readonly pointHoverRadius: number;
  readonly borderWidth: number;
}

export interface ScatterLineChartDefinition {
  readonly type: 'scatter-line';
  readonly series: ScatterLineChartResolvedSeries[];
  readonly appearance: ScatterLineChartAppearance;
  readonly scatterLineChartColors: ScatterLineChartResolvedColors;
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
    throw new Error(`[ScatterLineChart] Missing required CSS variable "${variableName}".`);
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

  throw new Error(`[ScatterLineChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

export const resolveScatterLineChartColors = (
  element: HTMLElement,
  colors?: ScatterLineChartColors,
): ScatterLineChartResolvedColors => {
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
  item: ScatterLineChartSeries,
  index: number,
  colors: ScatterLineChartResolvedColors,
  styles: CSSStyleDeclaration,
): string => {
  if (item.color) {
    return resolveColor(styles, item.color);
  }

  const color = colors.series[index % colors.series.length];

  if (!color) {
    throw new Error('[ScatterLineChart] At least one series color is required.');
  }

  return color;
};

const resolveSeries = (
  element: HTMLElement,
  series: ScatterLineChartSeries[],
  colors: ScatterLineChartResolvedColors,
  options?: ScatterLineChartOptions,
): ScatterLineChartResolvedSeries[] => {
  const styles = getComputedStyle(element);

  return series.map((item, index) => {
    const color = getSeriesColor(item, index, colors, styles);
    const pointColor = item.pointColor ? resolveColor(styles, item.pointColor) : color;

    const pointRadius = Math.max(
      0,
      item.pointRadius ?? options?.pointRadius ?? SCATTER_LINE_CHART_CONFIG.pointRadius,
    );
    const pointHoverRadius = Math.max(
      0,
      item.pointHoverRadius ??
        options?.pointHoverRadius ??
        Math.max(pointRadius, SCATTER_LINE_CHART_CONFIG.pointHoverRadius),
    );

    return {
      ...item,
      data: [...item.data],
      color,
      pointColor,
      pointRadius,
      pointHoverRadius: pointRadius === 0 ? 0 : pointHoverRadius,
      borderWidth: Math.max(
        0,
        item.borderWidth ?? options?.borderWidth ?? SCATTER_LINE_CHART_CONFIG.lineWidth,
      ),
    };
  });
};

export const createScatterLineChartDefinition = ({
  element,
  data,
  colors,
  appearance,
  options,
}: {
  readonly element: HTMLElement;
  readonly data: ScatterLineChartData;
  readonly colors: ScatterLineChartResolvedColors;
  readonly appearance: ScatterLineChartAppearance;
  readonly options?: ScatterLineChartOptions;
}): ScatterLineChartDefinition => ({
  type: 'scatter-line',
  series: resolveSeries(element, data.series, colors, options),
  appearance,
  scatterLineChartColors: colors,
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

  if (overrides.length === 0 || overrides.every((item) => asRecord(item)['data'] !== undefined)) {
    return override;
  }

  return overrides
    .map((item, index) => {
      const base = baseItems[index];
      if (!base || (item.type !== undefined && item.type !== base.type)) return item;

      const baseRecord = asRecord(base);
      const customRecord = asRecord(item);

      return {
        ...baseRecord,
        ...customRecord,
        itemStyle: mergeRecord(baseRecord['itemStyle'], customRecord['itemStyle']),
        lineStyle: mergeRecord(baseRecord['lineStyle'], customRecord['lineStyle']),
        emphasis: {
          ...mergeRecord(baseRecord['emphasis'], customRecord['emphasis']),
          itemStyle: mergeRecord(
            asRecord(baseRecord['emphasis'])['itemStyle'],
            asRecord(customRecord['emphasis'])['itemStyle'],
          ),
          lineStyle: mergeRecord(
            asRecord(baseRecord['emphasis'])['lineStyle'],
            asRecord(customRecord['emphasis'])['lineStyle'],
          ),
        },
      } as SeriesOption;
    })
    .concat(baseItems.slice(overrides.length));
};

/**
 * Merge shared Scatter Line options and native overrides without losing token-based
 * colors, tooltip formatting or animation settings.
 */
export const mergeScatterLineChartOptions = (
  generatedOptions: EChartsOption,
  options?: ScatterLineChartOptions,
): ScatterLineChartOptions => {
  const {
    crosshair = false,
    showLegend,
    boldLabels,
    boldLegends,
    isBoxVisible: _isBoxVisible,
    chartBackground: _chartBackground,
    pointRadius: _pointRadius,
    pointHoverRadius: _pointHoverRadius,
    borderWidth: _borderWidth,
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
    const customPointer = asAxisPointer(customTooltip.axisPointer);

    const pointerEnabled =
      crosshair && customTooltip.show !== false && customTooltip.trigger !== 'none';

    return {
      ...generatedTooltip,
      ...customTooltip,
      trigger: pointerEnabled
        ? 'axis'
        : resolveTooltipTrigger(customTooltip.trigger, generatedTooltip.trigger ?? 'item'),
      textStyle: {
        ...generatedTooltip.textStyle,
        ...customTooltip.textStyle,
      },
      axisPointer: {
        ...generatedPointer,
        ...customPointer,
        show: pointerEnabled,
        type: pointerEnabled ? 'cross' : resolveAxisPointerType(customPointer.type, 'none'),
        snap: customPointer.snap ?? pointerEnabled,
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
    height:
      options?.height ??
      `var(--scatter-line-chart-height, ${SCATTER_LINE_CHART_CONFIG.defaultHeight})`,
    grid: Array.isArray(grid)
      ? grid
      : {
          ...asRecord(generatedOptions.grid),
          bottom: legendVisible
            ? SCATTER_LINE_CHART_CONFIG.grid.bottom
            : SCATTER_LINE_CHART_CONFIG.grid.bottomWithoutLegend,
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
    ...(resolvedSeries !== undefined ? { series: resolvedSeries } : {}),
  };
};
