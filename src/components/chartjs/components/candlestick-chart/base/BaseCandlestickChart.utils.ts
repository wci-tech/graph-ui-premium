import { isFinite, isObject, safeTrim, toNumber } from '@wci-tech/core-ui-premium';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type { ChartJSData, ChartJSOptions } from '@/components/chartjs/ChartJS.types';

import type {
  CandlestickChartColors,
  CandlestickChartOptions,
  CandlestickChartPoint,
  CandlestickChartResolvedColors,
} from '../CandlestickChart.types';

import { CANDLESTICK_CHART_CONFIG } from './BaseCandlestickChart.constants';

type FinancialCandleColor = {
  readonly up: string;
  readonly down: string;
  readonly unchanged: string;
};

type FinancialCandlestickPoint = {
  readonly x: number;
  readonly o: number;
  readonly h: number;
  readonly l: number;
  readonly c: number;
};

type FinancialCandlestickDataset = {
  readonly type: 'candlestick';
  readonly label: string;
  readonly yAxisID: string;
  readonly data: FinancialCandlestickPoint[];
  readonly color: FinancialCandleColor;
  readonly backgroundColors: FinancialCandleColor;
  readonly borderColors: FinancialCandleColor;
  readonly wickColor: FinancialCandleColor;
};

type VolumeDataset = {
  readonly type: 'bar';
  readonly label: string;
  readonly yAxisID: string;
  readonly data: Array<{
    readonly x: number;
    readonly y: number;
  }>;
  readonly backgroundColor: string[];
  readonly borderWidth: number;
  readonly barPercentage: number;
  readonly categoryPercentage: number;
  readonly order: number;
};

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const getRecordConfig = (
  source: Record<string, unknown> | undefined,
  key: string,
): Record<string, unknown> => {
  const value = source?.[key];

  return isObject(value) ? value : {};
};

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = safeTrim(styles.getPropertyValue(variableName));

  if (!value) {
    throw new Error(`[CandlestickChart] Missing required CSS variable "${variableName}".`);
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

  throw new Error(`[CandlestickChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveTokenColor = (
  styles: CSSStyleDeclaration,
  variableName: string,
  override?: string,
): string => resolveColor(styles, override ?? resolveCssVariable(styles, variableName));

export const resolveCandlestickChartColors = (
  element: HTMLElement,
  colors?: CandlestickChartColors,
): CandlestickChartResolvedColors => {
  const styles = getComputedStyle(element);

  const up = resolveTokenColor(styles, CHART_COLOR_VARIABLES[2], colors?.up);

  const down = resolveTokenColor(styles, CHART_COLOR_VARIABLES[4], colors?.down);

  const unchanged = resolveTokenColor(styles, CHART_TOKEN_VARIABLES.axisText, colors?.unchanged);

  return {
    up,
    down,
    unchanged,
    volumeUp: resolveColor(styles, colors?.volumeUp ?? up),
    volumeDown: resolveColor(styles, colors?.volumeDown ?? down),
    axisText: resolveTokenColor(styles, CHART_TOKEN_VARIABLES.axisText, colors?.axisText),
    axisLine: resolveTokenColor(styles, CHART_TOKEN_VARIABLES.axisLine, colors?.axisLine),
    grid: resolveTokenColor(styles, CHART_TOKEN_VARIABLES.grid, colors?.grid),
    crosshair: resolveTokenColor(styles, CHART_TOKEN_VARIABLES.axisText, colors?.crosshair),
    crosshairLabelBackground: resolveTokenColor(
      styles,
      CHART_TOKEN_VARIABLES.tooltipBackground,
      colors?.crosshairLabelBackground,
    ),
    crosshairLabelText: resolveTokenColor(
      styles,
      CHART_TOKEN_VARIABLES.tooltipText,
      colors?.crosshairLabelText,
    ),
    tooltipBackground: resolveTokenColor(
      styles,
      CHART_TOKEN_VARIABLES.tooltipBackground,
      colors?.tooltipBackground,
    ),
    tooltipText: resolveTokenColor(styles, CHART_TOKEN_VARIABLES.tooltipText, colors?.tooltipText),
    tooltipBorder: resolveTokenColor(
      styles,
      CHART_TOKEN_VARIABLES.tooltipBorder,
      colors?.tooltipBorder,
    ),
  };
};

const toTimestamp = (value: CandlestickChartPoint['t']): number => {
  if (value instanceof Date) {
    return value.getTime();
  }

  if (typeof value === 'number') {
    return value;
  }

  return new Date(value).getTime();
};

const toFinancialDataPoint = (point: CandlestickChartPoint): FinancialCandlestickPoint => ({
  x: toTimestamp(point.t),
  o: toNumber(point.o, NaN),
  h: toNumber(point.h, NaN),
  l: toNumber(point.l, NaN),
  c: toNumber(point.c, NaN),
});

const getDefaultVolumeScaleMax = (data: CandlestickChartPoint[]): number => {
  const maxVolume = Math.max(...data.map((item) => toNumber(item.v, NaN)));

  const resolvedMax = isFinite(maxVolume) && maxVolume > 0 ? maxVolume : 1;

  return resolvedMax * CANDLESTICK_CHART_CONFIG.volumeScaleMultiplier;
};

export const createCandlestickChartOptions = ({
  data,
  labels,
  options,
  colors,
}: {
  readonly data: CandlestickChartPoint[];
  readonly labels?: string[];
  readonly options?: CandlestickChartOptions;
  readonly colors: CandlestickChartResolvedColors;
}): ChartJSOptions => {
  const optionRecord = isObject(options) ? options : undefined;

  const scalesConfig = getRecordConfig(optionRecord, 'scales');
  const xScaleConfig = getRecordConfig(scalesConfig, 'x');
  const yScaleConfig = getRecordConfig(scalesConfig, 'y');
  const volumeScaleConfig = getRecordConfig(scalesConfig, 'volume');

  const pluginOptions = getRecordConfig(optionRecord, 'plugins');
  const legendConfig = getRecordConfig(pluginOptions, 'legend');
  const legendLabels = getRecordConfig(legendConfig, 'labels');
  const tooltipConfig = getRecordConfig(pluginOptions, 'tooltip');

  const xFontSize = options?.fontSize?.x;
  const yFontSize = options?.fontSize?.y;
  const labelWeight = options?.boldLabels ? 'bold' : 'normal';
  const xTicks = getRecordConfig(xScaleConfig, 'ticks');
  const yTicks = getRecordConfig(yScaleConfig, 'ticks');
  const labelMap = new Map<number, string>();
  const hasCustomLabels =
    labels?.length === data.length &&
    data.some((point, index) => {
      const defaultLabel =
        point.t instanceof Date ? String(point.t.toJSON() ?? point.t) : String(point.t);
      return labels[index] !== defaultLabel;
    });

  if (hasCustomLabels) {
    data.forEach((point, index) => {
      const label = labels?.[index];

      if (label !== undefined) {
        labelMap.set(toTimestamp(point.t), label);
      }
    });
  }

  return {
    ...options,
    height:
      options?.height ?? `var(--candlestick-chart-height, ${CANDLESTICK_CHART_CONFIG.height}px)`,
    responsive: true,
    maintainAspectRatio: false,
    parsing: false,

    interaction: {
      mode: 'index',
      intersect: false,
      axis: 'x',
      ...getRecordConfig(optionRecord, 'interaction'),
    },

    scales: {
      ...scalesConfig,
      x: {
        ...xScaleConfig,
        type: 'time',
        time: {
          unit: options?.timeUnit ?? 'day',
          ...getRecordConfig(xScaleConfig, 'time'),
        },
        border: {
          display: true,
          color: colors.axisLine,
          ...getRecordConfig(xScaleConfig, 'border'),
        },
        grid: {
          display: true,
          drawTicks: true,
          color: colors.grid,
          ...getRecordConfig(xScaleConfig, 'grid'),
        },
        ticks: {
          color: colors.axisText,
          ...(labelMap.size > 0
            ? {
                source: 'data',
                callback: (value: string | number) => labelMap.get(Number(value)) ?? value,
              }
            : {}),
          ...xTicks,
          ...(typeof xTicks['font'] !== 'function'
            ? {
                font: {
                  weight: labelWeight,
                  ...(xFontSize !== undefined ? { size: xFontSize } : {}),
                  ...getRecordConfig(xTicks, 'font'),
                },
              }
            : {}),
        },
      },
      y: {
        ...yScaleConfig,
        beginAtZero: false,
        position: yScaleConfig['position'] ?? 'right',
        border: {
          display: true,
          color: colors.axisLine,
          ...getRecordConfig(yScaleConfig, 'border'),
        },
        grid: {
          display: true,
          drawTicks: true,
          color: colors.grid,
          ...getRecordConfig(yScaleConfig, 'grid'),
        },
        ticks: {
          color: colors.axisText,
          ...yTicks,
          ...(typeof yTicks['font'] !== 'function'
            ? {
                font: {
                  weight: labelWeight,
                  ...(yFontSize !== undefined ? { size: yFontSize } : {}),
                  ...getRecordConfig(yTicks, 'font'),
                },
              }
            : {}),
        },
      },
      volume: {
        type: 'linear',
        position: 'right',
        display: false,
        min: 0,
        max: getDefaultVolumeScaleMax(data),
        ...volumeScaleConfig,
        grid: {
          display: false,
          ...getRecordConfig(volumeScaleConfig, 'grid'),
        },
      },
    },

    plugins: {
      ...pluginOptions,
      candlestickCrosshair:
        pluginOptions['candlestickCrosshair'] === false
          ? false
          : {
              color: colors.crosshair,
              labelBackground: colors.crosshairLabelBackground,
              labelColor: colors.crosshairLabelText,
              ...getRecordConfig(pluginOptions, 'candlestickCrosshair'),
              enabled:
                options?.crosshair ??
                getRecordConfig(pluginOptions, 'candlestickCrosshair')['enabled'] ??
                true,
            },
      legend:
        pluginOptions['legend'] === false
          ? false
          : {
              ...legendConfig,
              display: options?.showLegend ?? legendConfig['display'] ?? false,
              labels: {
                color: colors.axisText,
                ...legendLabels,
                ...(typeof legendLabels['font'] !== 'function'
                  ? {
                      font: {
                        weight: options?.boldLegends ? 'bold' : 'normal',
                        ...getRecordConfig(legendLabels, 'font'),
                      },
                    }
                  : {}),
              },
            },
      tooltip:
        pluginOptions['tooltip'] === false
          ? false
          : {
              mode: 'index',
              intersect: false,
              backgroundColor: colors.tooltipBackground,
              titleColor: colors.tooltipText,
              bodyColor: colors.tooltipText,
              footerColor: colors.tooltipText,
              borderColor: colors.tooltipBorder,
              borderWidth: 1,
              ...tooltipConfig,
            },
      datalabels:
        pluginOptions['datalabels'] === false
          ? false
          : {
              display: false,
              ...getRecordConfig(pluginOptions, 'datalabels'),
            },
    },
  };
};

export const createCandlestickChartData = ({
  data,
  colors,
}: {
  readonly data: CandlestickChartPoint[];
  readonly colors: CandlestickChartResolvedColors;
}): ChartJSData => {
  const candleColors: FinancialCandleColor = {
    up: colors.up,
    down: colors.down,
    unchanged: colors.unchanged,
  };

  const candleDataset: FinancialCandlestickDataset = {
    type: 'candlestick',
    label: 'OHLC',
    yAxisID: 'y',
    data: data.map(toFinancialDataPoint),
    color: candleColors,
    backgroundColors: candleColors,
    borderColors: candleColors,
    wickColor: candleColors,
  };

  const volumeDataset: VolumeDataset = {
    type: 'bar',
    label: 'Volume',
    yAxisID: 'volume',
    data: data.map((item) => ({
      x: toTimestamp(item.t),
      y: toNumber(item.v, NaN),
    })),
    backgroundColor: data.map((item) => {
      const open = toNumber(item.o, NaN);
      const close = toNumber(item.c, NaN);

      return close > open ? colors.volumeUp : close < open ? colors.volumeDown : colors.unchanged;
    }),
    borderWidth: 0,
    barPercentage: CANDLESTICK_CHART_CONFIG.volumeBarPercentage,
    categoryPercentage: CANDLESTICK_CHART_CONFIG.volumeCategoryPercentage,
    order: CANDLESTICK_CHART_CONFIG.volumeOrder,
  };

  return {
    datasets: [volumeDataset, candleDataset],
  } as unknown as ChartJSData;
};
