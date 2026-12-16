import type { TooltipItem } from 'chart.js';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { isRecord } from '@/common/utils/Common.utils';
import type {
  ChartJSData,
  ChartJSDataset,
  ChartJSOptions,
} from '@/components/chartjs/ChartJS.types';

import type {
  BarChartColors,
  BarChartDataset,
  BarChartOptions,
  BarChartResolvedColors,
} from '../BarChart.types';

import { BAR_CHART_CONFIG } from './BaseBarChart.constants';

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const getRecordConfig = (
  source: Record<string, unknown> | undefined,
  key: string,
): Record<string, unknown> => {
  const value = source?.[key];

  return isRecord(value) ? value : {};
};

/**
 * Reads a required CSS custom property from the chart element.
 */
const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = styles.getPropertyValue(variableName).trim();

  if (!value) {
    throw new Error(`[BarChart] Missing required CSS variable "${variableName}".`);
  }

  return value;
};

/**
 * Resolves a color before passing it to Chart.js.
 *
 * Canvas APIs cannot understand CSS var() expressions directly,
 * therefore CSS variables are converted to computed values.
 */
const resolveColor = (styles: CSSStyleDeclaration, color: string): string => {
  const normalizedColor = color.trim();
  const match = normalizedColor.match(CSS_VARIABLE_PATTERN);

  if (!match) {
    return normalizedColor;
  }

  const variableName = match[1];

  if (!variableName) {
    return normalizedColor;
  }

  const resolvedColor = styles.getPropertyValue(variableName).trim();

  if (resolvedColor) {
    return resolveColor(styles, resolvedColor);
  }

  const fallback = match[2]?.trim();

  if (fallback) {
    return resolveColor(styles, fallback);
  }

  throw new Error(`[BarChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): readonly string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

const resolveTokenColor = (
  styles: CSSStyleDeclaration,
  color: string | undefined,
  variableName: string,
): string =>
  color
    ? resolveColor(styles, color)
    : resolveColor(styles, resolveCssVariable(styles, variableName));

/**
 * Resolves all chart-level colors.
 *
 * Precedence:
 * consumer colors prop -> WCI root chart tokens.
 */
export const resolveBarChartColors = (
  element: HTMLElement,
  colors?: BarChartColors,
): BarChartResolvedColors => {
  const styles = getComputedStyle(element);

  const series = colors?.series?.length
    ? colors.series.map((color) => resolveColor(styles, color))
    : resolveDefaultSeriesColors(styles);

  return {
    series,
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

/**
 * Resolves the dataset bar color.
 *
 * Precedence:
 * dataset.color -> resolved automatic series palette.
 */
const getSeriesColor = (
  dataset: BarChartDataset,
  index: number,
  colors: BarChartResolvedColors,
  styles: CSSStyleDeclaration,
): string => {
  if (dataset.color) {
    return resolveColor(styles, dataset.color);
  }

  const color = colors.series[index % colors.series.length];

  if (!color) {
    throw new Error('[BarChart] At least one series color is required.');
  }

  return resolveColor(styles, color);
};

/**
 * Rounds only the value-end corners of the bar.
 *
 * Vertical:
 * top-left + top-right rounded.
 *
 * Horizontal:
 * top-right + bottom-right rounded.
 */
const getBarBorderRadius = (radius: number, horizontal: boolean) =>
  horizontal
    ? {
        topLeft: 0,
        topRight: radius,
        bottomLeft: 0,
        bottomRight: radius,
      }
    : {
        topLeft: radius,
        topRight: radius,
        bottomLeft: 0,
        bottomRight: 0,
      };

/**
 * Creates the final Chart.js BarChart dataset configuration.
 *
 * All CSS variables are resolved before colors reach the canvas.
 */
export const createBarChartData = ({
  labels,
  data,
  colors,
  rootElement,
  options,
}: {
  readonly labels: string[];
  readonly data: BarChartDataset[];
  readonly colors: BarChartResolvedColors;
  readonly rootElement: HTMLElement;
  readonly options?: BarChartOptions;
}): ChartJSData => {
  const styles = getComputedStyle(rootElement);
  const horizontal = options?.horizontal === true;

  return {
    labels,
    datasets: data.map<ChartJSDataset>((dataset, index) => {
      const barColor = getSeriesColor(dataset, index, colors, styles);
      const barWidth = dataset.barWidth ?? options?.barWidth ?? BAR_CHART_CONFIG.barWidth;
      const borderRadius = dataset.borderRadius ?? BAR_CHART_CONFIG.borderRadius;

      return {
        ...dataset,
        backgroundColor: barColor,
        borderColor: barColor,
        borderWidth: dataset.borderWidth ?? BAR_CHART_CONFIG.borderWidth,
        borderRadius: getBarBorderRadius(borderRadius, horizontal),
        borderSkipped: false,
        barThickness: barWidth,
        maxBarThickness: dataset.maxBarWidth ?? barWidth,
        categoryPercentage:
          dataset.categoryPercentage ??
          options?.categoryPercentage ??
          BAR_CHART_CONFIG.categoryPercentage,
        barPercentage:
          dataset.barPercentage ?? options?.barPercentage ?? BAR_CHART_CONFIG.barPercentage,
      };
    }),
  };
};

/**
 * Creates the final Chart.js BarChart options.
 *
 * Precedence:
 * WCI root tokens -> colors prop -> direct Chart.js options.
 */
export const createBarChartOptions = ({
  options,
  colors,
}: {
  readonly options?: BarChartOptions;
  readonly colors: BarChartResolvedColors;
}): ChartJSOptions => {
  const optionRecord = isRecord(options) ? options : undefined;

  const scalesConfig = getRecordConfig(optionRecord, 'scales');
  const xScaleConfig = getRecordConfig(scalesConfig, 'x');
  const yScaleConfig = getRecordConfig(scalesConfig, 'y');

  const xGridConfig = getRecordConfig(xScaleConfig, 'grid');
  const yGridConfig = getRecordConfig(yScaleConfig, 'grid');

  const xBorderConfig = getRecordConfig(xScaleConfig, 'border');
  const yBorderConfig = getRecordConfig(yScaleConfig, 'border');

  const xTicksConfig = getRecordConfig(xScaleConfig, 'ticks');
  const yTicksConfig = getRecordConfig(yScaleConfig, 'ticks');

  const pluginOptions = getRecordConfig(optionRecord, 'plugins');
  const legendConfig = getRecordConfig(pluginOptions, 'legend');
  const legendLabelsConfig = getRecordConfig(legendConfig, 'labels');
  const tooltipConfig = getRecordConfig(pluginOptions, 'tooltip');
  const tooltipCallbacksConfig = getRecordConfig(tooltipConfig, 'callbacks');
  const datalabelsConfig = getRecordConfig(pluginOptions, 'datalabels');
  const crosshairConfig = getRecordConfig(pluginOptions, 'crosshair');
  const interactionConfig = getRecordConfig(optionRecord, 'interaction');

  const xFontSize = options?.fontSize?.x;
  const yFontSize = options?.fontSize?.y;
  const crosshairEnabled = options?.crosshair === true;
  const labelWeight = options?.boldLabels ? 'bold' : 'normal';

  return {
    ...options,
    indexAxis: options?.horizontal ? 'y' : 'x',
    responsive: true,
    maintainAspectRatio: false,

    interaction: {
      mode: crosshairEnabled ? 'index' : 'nearest',
      intersect: !crosshairEnabled,
      ...interactionConfig,
    },

    scales: {
      ...scalesConfig,
      x: {
        ...(options?.horizontal ? { beginAtZero: true } : {}),
        ...xScaleConfig,
        grid: {
          color: colors.grid,
          drawBorder: false,
          ...xGridConfig,
        },
        border: {
          color: colors.axisLine,
          ...xBorderConfig,
        },
        ticks: {
          color: colors.axisText,
          font: {
            weight: labelWeight,
            ...(xFontSize !== undefined ? { size: xFontSize } : {}),
          },
          ...xTicksConfig,
        },
      },
      y: {
        ...(!options?.horizontal ? { beginAtZero: true } : {}),
        ...yScaleConfig,
        grid: {
          color: colors.grid,
          drawBorder: false,
          ...yGridConfig,
        },
        border: {
          color: colors.axisLine,
          ...yBorderConfig,
        },
        ticks: {
          color: colors.axisText,
          font: {
            weight: labelWeight,
            ...(yFontSize !== undefined ? { size: yFontSize } : {}),
          },
          ...yTicksConfig,
        },
      },
    },

    plugins: {
      ...pluginOptions,
      crosshair: {
        enabled: crosshairEnabled,
        color: colors.axisText,
        lineWidth: 1,
        lineDash: [4, 4],
        showVertical: true,
        showHorizontal: true,
        ...crosshairConfig,
      },
      legend: {
        display: options?.showLegend ?? true,
        position: 'top',
        align: 'center',
        ...legendConfig,
        labels: {
          usePointStyle: false,
          boxWidth: BAR_CHART_CONFIG.legendBoxWidth,
          boxHeight: BAR_CHART_CONFIG.legendBoxHeight,
          padding: BAR_CHART_CONFIG.legendPadding,
          color: colors.axisText,
          font: {
            weight: options?.boldLegends ? 'bold' : 'normal',
          },
          ...legendLabelsConfig,
        },
      },
      tooltip: {
        mode: crosshairEnabled ? 'index' : 'nearest',
        intersect: !crosshairEnabled,
        position: 'nearest',
        caretPadding: BAR_CHART_CONFIG.tooltipCaretPadding,
        backgroundColor: colors.tooltipBackground,
        titleColor: colors.tooltipText,
        bodyColor: colors.tooltipText,
        borderColor: colors.tooltipBorder,
        ...tooltipConfig,
        callbacks: {
          label: (context: TooltipItem<'bar'>) => {
            const datasetLabel = context.dataset.label ?? 'Dataset';
            const value = options?.horizontal ? context.parsed.x : context.parsed.y;

            return `${datasetLabel}: ${value}`;
          },
          ...tooltipCallbacksConfig,
        },
      },
      datalabels: {
        display: false,
        color: colors.axisText,
        ...datalabelsConfig,
      },
    },

    onClick: options?.['onClick'],
  };
};
