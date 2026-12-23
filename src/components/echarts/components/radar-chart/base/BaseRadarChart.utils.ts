import { isFinite, isObject, safeTrim } from '@wci-tech/core-ui-premium';
import type { EChartsOption } from 'echarts';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  EChartsDefinition,
  EChartsSeriesDefinition,
} from '@/components/echarts/ECharts.types';

import type {
  RadarChartColors,
  RadarChartData,
  RadarChartOptions,
  RadarChartResolvedColors,
  RadarChartSeries,
} from '../RadarChart.types';

import { RADAR_CHART_CONFIG } from './BaseRadarChart.constants';

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

export type RadarChartResolvedSeries = EChartsSeriesDefinition & {
  readonly label: string;
  readonly data: number[];
  readonly color: string;
  readonly pointColor?: string;
  readonly pointRadius?: number;
  readonly borderWidth?: number;
};

export type RadarChartDefinition = EChartsDefinition & {
  readonly type: 'radar';
  readonly labels: string[];
  readonly series: RadarChartResolvedSeries[];
  readonly radarChartColors: RadarChartResolvedColors;
  readonly boldLabels: boolean;
  readonly boldLegends: boolean;
  readonly showLegend: boolean;
  readonly chartBackground?: string;
};

const asRecord = (value: unknown): Record<string, unknown> => (isObject(value) ? value : {});

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = safeTrim(styles.getPropertyValue(variableName));

  if (!value) {
    throw new Error(`[RadarChart] Missing required CSS variable "${variableName}".`);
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

  throw new Error(`[RadarChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

export const resolveRadarChartColors = (
  element: HTMLElement,
  colors?: RadarChartColors,
): RadarChartResolvedColors => {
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
  item: RadarChartSeries,
  index: number,
  colors: RadarChartResolvedColors,
  styles: CSSStyleDeclaration,
): string => {
  if (item.color) {
    return resolveColor(styles, item.color);
  }

  const color = colors.series[index % colors.series.length];

  if (!color) {
    throw new Error('[RadarChart] At least one series color is required.');
  }

  return color;
};

const resolveSeries = (
  element: HTMLElement,
  series: RadarChartSeries[],
  colors: RadarChartResolvedColors,
): RadarChartResolvedSeries[] => {
  const styles = getComputedStyle(element);

  return series.map((item, index) => ({
    label: item.label,
    data: Array.from(item.data, (value) => (isFinite(value) ? value : 0)),
    color: getSeriesColor(item, index, colors, styles),
    ...(item.pointColor !== undefined ? { pointColor: resolveColor(styles, item.pointColor) } : {}),
    ...(item.pointRadius !== undefined ? { pointRadius: item.pointRadius } : {}),
    ...(item.borderWidth !== undefined ? { borderWidth: item.borderWidth } : {}),
  }));
};

export const createRadarChartDefinition = ({
  element,
  data,
  colors,
  options,
}: {
  readonly element: HTMLElement;
  readonly data: RadarChartData;
  readonly colors: RadarChartResolvedColors;
  readonly options?: RadarChartOptions;
}): RadarChartDefinition => ({
  type: 'radar',
  labels: [...data.labels],
  series: resolveSeries(element, data.series, colors),
  radarChartColors: colors,
  boldLabels: options?.boldLabels ?? false,
  boldLegends: options?.boldLegends ?? false,
  showLegend:
    typeof asRecord(options?.legend)['show'] === 'boolean'
      ? asRecord(options?.legend)['show'] === true
      : (options?.showLegend ?? true),
  ...(options?.chartBackground !== undefined
    ? { chartBackground: resolveColor(getComputedStyle(element), options.chartBackground) }
    : {}),
});

/**
 * Retains the generated radar data when consumers override native series styles.
 * Explicit native data remains supported for direct renderer consumers.
 */
const mergeSeries = (generated: EChartsOption['series'], custom: EChartsOption['series']) => {
  if (custom === undefined) return generated;

  const generatedSeries = Array.isArray(generated) ? generated : [generated];
  const customSeries = Array.isArray(custom) ? custom : [custom];

  return customSeries.map((series, index) => {
    const base = asRecord(generatedSeries[index]);
    const override = asRecord(series);

    if (!generatedSeries[index]) return series;

    const styleKeys = ['itemStyle', 'lineStyle', 'areaStyle'] as const;
    const data = Array.isArray(base['data']) ? base['data'] : [];

    const mergeItemStyle = (item: Record<string, unknown>) => ({
      ...item,
      ...(override['symbol'] !== undefined ? { symbol: override['symbol'] } : {}),
      ...(override['symbolSize'] !== undefined ? { symbolSize: override['symbolSize'] } : {}),
      ...Object.fromEntries(
        styleKeys.map((key) => [key, { ...asRecord(item[key]), ...asRecord(override[key]) }]),
      ),
      emphasis: {
        ...asRecord(item['emphasis']),
        ...asRecord(override['emphasis']),
        ...Object.fromEntries(
          styleKeys.map((key) => [
            key,
            {
              ...asRecord(asRecord(item['emphasis'])[key]),
              ...asRecord(override[key]),
              ...asRecord(asRecord(override['emphasis'])[key]),
            },
          ]),
        ),
      },
    });

    return {
      ...base,
      ...override,
      data:
        override['data'] ??
        data.map((item: unknown) => (isObject(item) ? mergeItemStyle(item) : item)),
    };
  });
};

export const mergeRadarChartOptions = (
  generatedOptions: EChartsOption,
  options?: RadarChartOptions,
): RadarChartOptions => {
  const {
    crosshair: _crosshair,
    showLegend,
    boldLabels: _boldLabels,
    boldLegends: _boldLegends,
    isBoxVisible: _isBoxVisible,
    chartBackground: _chartBackground,
    tooltip,
    legend,
    radar,
    series,
    ...rest
  } = options ?? {};

  const generatedTooltip = asRecord(generatedOptions.tooltip);
  const customTooltip = asRecord(tooltip);
  const generatedLegend = asRecord(generatedOptions.legend);
  const customLegend = asRecord(legend);
  const generatedRadar = asRecord(generatedOptions.radar);
  const customRadar = asRecord(radar);

  const mergeRadar = (override: Record<string, unknown>) => ({
    ...generatedRadar,
    ...override,
    axisName: {
      ...asRecord(generatedRadar['axisName']),
      ...asRecord(override['axisName']),
    },
    ...Object.fromEntries(
      ['axisLine', 'splitLine', 'splitArea'].map((key) => [
        key,
        {
          ...asRecord(generatedRadar[key]),
          ...asRecord(override[key]),
          [key === 'splitArea' ? 'areaStyle' : 'lineStyle']: {
            ...asRecord(
              asRecord(generatedRadar[key])[key === 'splitArea' ? 'areaStyle' : 'lineStyle'],
            ),
            ...asRecord(asRecord(override[key])[key === 'splitArea' ? 'areaStyle' : 'lineStyle']),
          },
        },
      ]),
    ),
  });

  return {
    ...generatedOptions,
    ...rest,
    height: options?.height ?? `var(--radar-chart-height, ${RADAR_CHART_CONFIG.defaultHeight})`,
    radar: Array.isArray(radar) ? radar : mergeRadar(customRadar),
    legend: Array.isArray(legend)
      ? legend
      : {
          ...generatedLegend,
          ...(showLegend !== undefined ? { show: showLegend } : {}),
          ...customLegend,
          textStyle: {
            ...asRecord(generatedLegend['textStyle']),
            ...asRecord(customLegend['textStyle']),
          },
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
          axisPointer: {
            ...asRecord(generatedTooltip['axisPointer']),
            ...asRecord(customTooltip['axisPointer']),
          },
        },
    ...(series !== undefined ? { series: mergeSeries(generatedOptions.series, series) } : {}),
  } as RadarChartOptions;
};
