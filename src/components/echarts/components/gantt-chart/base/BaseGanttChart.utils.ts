import { isObject, safeTrim } from '@wci-tech/core-ui-premium';
import type { DataZoomComponentOption, EChartsOption, SeriesOption } from 'echarts';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';

import type {
  GanttChartColors,
  GanttChartOptions,
  GanttChartResolvedColors,
  GanttChartTask,
} from '../GanttChart.types';

import { GANTT_CHART_CONFIG } from './BaseGanttChart.constants';

export interface GanttChartResolvedTask extends GanttChartTask {
  readonly color: string;
}

export interface GanttChartDefinition {
  readonly type: 'gantt';
  readonly data: GanttChartResolvedTask[];
  readonly ganttChartColors: GanttChartResolvedColors;
  readonly ganttChartOptions?: GanttChartOptions;
}

const CHART_NAME = 'GanttChart';

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const asRecord = (value: unknown): Record<string, unknown> => (isObject(value) ? value : {});

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = safeTrim(styles.getPropertyValue(variableName));

  if (!value) {
    throw new Error(`[${CHART_NAME}] Missing required CSS variable "${variableName}".`);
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

  throw new Error(`[${CHART_NAME}] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

const resolveSeriesColors = (styles: CSSStyleDeclaration, colors?: readonly string[]): string[] =>
  colors?.length
    ? colors.map((color) => resolveColor(styles, color))
    : resolveDefaultSeriesColors(styles);

const resolveTokenColor = (
  styles: CSSStyleDeclaration,
  color: string | undefined,
  variableName: string,
): string =>
  color
    ? resolveColor(styles, color)
    : resolveColor(styles, resolveCssVariable(styles, variableName));

export const resolveGanttChartColors = (
  element: HTMLElement,
  colors?: GanttChartColors,
): GanttChartResolvedColors => {
  const styles = getComputedStyle(element);

  return {
    series: resolveSeriesColors(styles, colors?.series),
    axisText: resolveTokenColor(styles, colors?.axisText, CHART_TOKEN_VARIABLES.axisText),
    axisLine: resolveTokenColor(styles, colors?.axisLine, CHART_TOKEN_VARIABLES.axisLine),
    grid: resolveTokenColor(styles, colors?.grid, CHART_TOKEN_VARIABLES.grid),
    tooltipBackground: resolveTokenColor(
      styles,
      colors?.tooltipBackground,
      CHART_TOKEN_VARIABLES.tooltipBackground,
    ),
    tooltipText: resolveTokenColor(styles, colors?.tooltipText, CHART_TOKEN_VARIABLES.tooltipText),
    tooltipBorder: resolveTokenColor(
      styles,
      colors?.tooltipBorder,
      CHART_TOKEN_VARIABLES.tooltipBorder,
    ),
  };
};

const resolveTasks = (
  element: HTMLElement,
  data: GanttChartTask[],
  colors: GanttChartResolvedColors,
): GanttChartResolvedTask[] => {
  const styles = getComputedStyle(element);

  if (colors.series.length === 0) {
    throw new Error('[GanttChart] At least one series color is required.');
  }

  return data.map((task, index) => {
    const paletteColor = colors.series[index % colors.series.length];

    if (!paletteColor) {
      throw new Error('[GanttChart] Unable to resolve series color.');
    }

    return {
      ...task,
      color: task.color ? resolveColor(styles, task.color) : paletteColor,
    };
  });
};

export const createGanttChartDefinition = ({
  element,
  data,
  colors,
  options,
}: {
  readonly element: HTMLElement;
  readonly data: GanttChartTask[];
  readonly colors: GanttChartResolvedColors;
  readonly options?: GanttChartOptions;
}): GanttChartDefinition => ({
  type: 'gantt',
  data: resolveTasks(element, data, colors),
  ganttChartColors: colors,
  ...(options
    ? {
        ganttChartOptions: options,
      }
    : {}),
});

const getDataZoom = (
  generatedDataZoom: EChartsOption['dataZoom'],
  customDataZoom: EChartsOption['dataZoom'],
): DataZoomComponentOption | DataZoomComponentOption[] | undefined =>
  customDataZoom !== undefined ? customDataZoom : generatedDataZoom;

const getSeries = (
  generatedSeries: EChartsOption['series'],
  customSeries: EChartsOption['series'],
): SeriesOption | SeriesOption[] | undefined =>
  customSeries !== undefined ? customSeries : generatedSeries;

/**
 * Merges native overrides with the generated Gantt options while retaining
 * theme colors in nested axis and tooltip styles.
 */
export const mergeGanttChartOptions = (
  generatedOptions: EChartsOption,
  options?: GanttChartOptions,
): GanttChartOptions => {
  const {
    timeUnit: _timeUnit,
    crosshair = false,
    boldLabels: _boldLabels,
    boldLegends,
    isBoxVisible: _isBoxVisible,
    grid,
    xAxis,
    yAxis,
    tooltip,
    legend,
    toolbox,
    dataZoom,
    series,
    ...rest
  } = options ?? {};

  const mergeAxis = (
    generated: EChartsOption['xAxis'] | EChartsOption['yAxis'],
    custom: EChartsOption['xAxis'] | EChartsOption['yAxis'],
  ) => {
    const base = asRecord(generated);
    const override = asRecord(custom);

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
      axisTick: {
        ...asRecord(base['axisTick']),
        ...asRecord(override['axisTick']),
        lineStyle: {
          ...asRecord(asRecord(base['axisTick'])['lineStyle']),
          ...asRecord(asRecord(override['axisTick'])['lineStyle']),
        },
      },
      splitLine: {
        ...asRecord(base['splitLine']),
        ...asRecord(override['splitLine']),
        lineStyle: {
          ...asRecord(asRecord(base['splitLine'])['lineStyle']),
          ...asRecord(asRecord(override['splitLine'])['lineStyle']),
        },
      },
    };
  };

  const generatedTooltip = asRecord(generatedOptions.tooltip);
  const customTooltip = asRecord(tooltip);

  const mergedOptions: GanttChartOptions = {
    ...generatedOptions,
    ...rest,
    height: options?.height ?? `var(--gantt-chart-height, ${GANTT_CHART_CONFIG.defaultHeight})`,
    ...(legend !== undefined
      ? {
          legend: Array.isArray(legend)
            ? legend
            : {
                ...asRecord(generatedOptions.legend),
                ...asRecord(legend),
                textStyle: {
                  ...asRecord(asRecord(generatedOptions.legend)['textStyle']),
                  ...(boldLegends !== undefined
                    ? ({ fontWeight: boldLegends ? 'bold' : 'normal' } as const)
                    : {}),
                  ...asRecord(asRecord(legend)['textStyle']),
                },
              },
        }
      : {}),
    grid: Array.isArray(grid)
      ? grid
      : {
          ...asRecord(generatedOptions.grid),
          ...asRecord(grid),
        },
    xAxis: Array.isArray(xAxis) ? xAxis : mergeAxis(generatedOptions.xAxis, xAxis),
    yAxis: Array.isArray(yAxis) ? yAxis : mergeAxis(generatedOptions.yAxis, yAxis),
    tooltip: Array.isArray(tooltip)
      ? tooltip
      : {
          ...generatedTooltip,
          ...customTooltip,
          ...(crosshair
            ? {
                trigger: 'axis' as const,
                axisPointer: {
                  ...asRecord(generatedTooltip['axisPointer']),
                  ...asRecord(customTooltip['axisPointer']),
                  show: true,
                  type: 'cross' as const,
                  axis: 'y' as const,
                  snap: false,
                },
              }
            : {}),
          textStyle: {
            ...asRecord(generatedTooltip['textStyle']),
            ...asRecord(customTooltip['textStyle']),
          },
        },
    toolbox: Array.isArray(toolbox)
      ? toolbox
      : {
          ...asRecord(generatedOptions.toolbox),
          ...asRecord(toolbox),
        },
  };

  const resolvedDataZoom = getDataZoom(generatedOptions.dataZoom, dataZoom);
  const resolvedSeries = getSeries(generatedOptions.series, series);

  if (resolvedDataZoom !== undefined) {
    mergedOptions.dataZoom = resolvedDataZoom;
  }

  if (resolvedSeries !== undefined) {
    mergedOptions.series = resolvedSeries;
  }

  return mergedOptions;
};
