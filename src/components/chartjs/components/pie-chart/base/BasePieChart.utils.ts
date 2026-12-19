import type { Plugin, TooltipItem } from 'chart.js';
import type { Context } from 'chartjs-plugin-datalabels';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type { ChartJSData, ChartJSOptions } from '@/components/chartjs/ChartJS.types';

import type { PieChartColors, PieChartOptions, PieChartResolvedColors } from '../PieChart.types';

import { PIE_CHART_CONFIG } from './BasePieChart.constants';

type PieChartDataset = {
  readonly label: string;
  readonly data: number[];
  readonly backgroundColor?: string[];
};

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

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
    throw new Error(`[PieChart] Missing required CSS variable "${variableName}".`);
  }

  return value;
};

/**
 * Resolves a color before passing it to Chart.js.
 *
 * Canvas APIs cannot understand CSS var() expressions directly,
 * therefore CSS variables are converted to their computed values.
 */
const resolveColor = (styles: CSSStyleDeclaration, color: string): string => {
  const normalizedColor = color.trim();
  const match = normalizedColor.match(CSS_VARIABLE_PATTERN);

  if (!match) return normalizedColor;

  const variableName = match[1];

  if (!variableName) return normalizedColor;

  const resolvedColor = styles.getPropertyValue(variableName).trim();

  if (resolvedColor) return resolveColor(styles, resolvedColor);

  const fallback = match[2]?.trim();

  if (fallback) return resolveColor(styles, fallback);

  throw new Error(`[PieChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): readonly string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

/**
 * Resolves all Pie Chart colors.
 *
 * Precedence:
 * consumer colors prop -> WCI root chart tokens.
 */
export const resolvePieChartColors = (
  element: HTMLElement,
  colors?: PieChartColors,
): PieChartResolvedColors => {
  const styles = getComputedStyle(element);

  const series =
    colors?.series && colors.series.length > 0
      ? colors.series.map((color) => resolveColor(styles, color))
      : resolveDefaultSeriesColors(styles);

  const resolveToken = (name: string): string =>
    resolveColor(styles, resolveCssVariable(styles, name));

  return {
    series,
    label: colors?.label
      ? resolveColor(styles, colors.label)
      : resolveToken(CHART_TOKEN_VARIABLES.axisText),
    border: colors?.border
      ? resolveColor(styles, colors.border)
      : resolveToken(CHART_TOKEN_VARIABLES.axisLine),
    crosshair: colors?.crosshair
      ? resolveColor(styles, colors.crosshair)
      : resolveToken(CHART_TOKEN_VARIABLES.axisText),
    tooltipBackground: colors?.tooltipBackground
      ? resolveColor(styles, colors.tooltipBackground)
      : resolveToken(CHART_TOKEN_VARIABLES.tooltipBackground),
    tooltipText: colors?.tooltipText
      ? resolveColor(styles, colors.tooltipText)
      : resolveToken(CHART_TOKEN_VARIABLES.tooltipText),
    tooltipBorder: colors?.tooltipBorder
      ? resolveColor(styles, colors.tooltipBorder)
      : resolveToken(CHART_TOKEN_VARIABLES.tooltipBorder),
  };
};

const getSeriesColor = (colors: PieChartResolvedColors, index: number): string => {
  const color = colors.series[index % colors.series.length];

  if (!color) {
    throw new Error('[PieChart] At least one series color is required.');
  }

  return color;
};

const hiddenScales = {
  x: {
    display: false,
    grid: {
      display: false,
      drawOnChartArea: false,
      drawTicks: false,
    },
    ticks: {
      display: false,
    },
    border: {
      display: false,
    },
  },
  y: {
    display: false,
    grid: {
      display: false,
      drawOnChartArea: false,
      drawTicks: false,
    },
    ticks: {
      display: false,
    },
    border: {
      display: false,
    },
  },
};

interface PieCrosshairOptions {
  readonly enabled?: boolean;
  readonly color?: string;
  readonly lineWidth?: number;
  readonly lineDash?: number[];
  readonly showHorizontal?: boolean;
  readonly showVertical?: boolean;
}

/**
 * Pie charts do not have Cartesian scales. Draw the crosshair directly
 * in the chart area, independently of tooltip or active slice selection.
 */
export const createPieCrosshairPlugin = (): Plugin => {
  let pointer: { x: number; y: number } | undefined;

  return {
    id: 'pieCrosshair',
    afterEvent: (_chart, args, options) => {
      const { x, y, type } = args.event;
      const config = options as PieCrosshairOptions;

      const next =
        config.enabled === true &&
          args.inChartArea &&
          type !== 'mouseout' &&
          typeof x === 'number' &&
          typeof y === 'number'
          ? { x, y }
          : undefined;

      if (pointer?.x !== next?.x || pointer?.y !== next?.y) {
        pointer = next;
        args.changed = true;
      }
    },
    afterUpdate: (_chart, _args, options) => {
      if (!(options as PieCrosshairOptions).enabled) pointer = undefined;
    },
    afterDatasetsDraw: (chart, _args, options) => {
      const config = options as PieCrosshairOptions;

      if (!config.enabled || !pointer) return;

      const { ctx, chartArea } = chart;
      const { x, y } = pointer;

      if (x < chartArea.left || x > chartArea.right || y < chartArea.top || y > chartArea.bottom) {
        return;
      }

      ctx.save();
      ctx.strokeStyle = config.color ?? '#000000';
      ctx.lineWidth = config.lineWidth ?? PIE_CHART_CONFIG.crosshairWidth;
      ctx.setLineDash(config.lineDash ?? [...PIE_CHART_CONFIG.crosshairDash]);

      if (config.showHorizontal !== false) {
        ctx.beginPath();
        ctx.moveTo(chartArea.left, y);
        ctx.lineTo(chartArea.right, y);
        ctx.stroke();
      }

      if (config.showVertical !== false) {
        ctx.beginPath();
        ctx.moveTo(x, chartArea.top);
        ctx.lineTo(x, chartArea.bottom);
        ctx.stroke();
      }

      ctx.restore();
    },
    afterDestroy: () => {
      pointer = undefined;
    },
  };
};

const getPercentage = (
  dataIndex: number,
  values: readonly unknown[],
  isVisible: (index: number) => boolean,
): number => {
  const visibleValues = Array.from(values, (value, index) =>
    typeof value === 'number' && Number.isFinite(value) && value > 0 && isVisible(index)
      ? value
      : 0,
  );

  const total = visibleValues.reduce((sum, value) => sum + value, 0);

  if (!total || !Number.isFinite(total)) return 0;

  // Keep rounded percentages consistent with the native ECharts pie calculation.
  const scale = 10 ** PIE_CHART_CONFIG.percentagePrecision;
  const shares = visibleValues.map((value) => (value / total) * 100 * scale);
  const seats = shares.map(Math.floor);
  const remaining = 100 * scale - seats.reduce((sum, value) => sum + value, 0);

  const remainders = shares
    .map((value, index) => ({
      index,
      fraction: value - (seats[index] ?? 0),
    }))
    .sort((a, b) => b.fraction - a.fraction);

  remainders.slice(0, Math.max(0, remaining)).forEach(({ index }) => {
    seats[index] = (seats[index] ?? 0) + 1;
  });

  return (seats[dataIndex] ?? 0) / scale;
};

/**
 * Creates one slice per label. Invalid or missing values produce empty slices;
 * additional values without labels are ignored.
 *
 * Native arc and dataset colors take precedence over the shared palette.
 */
export const createPieChartData = ({
  label = 'Pie',
  labels,
  data,
  colors,
  options,
}: {
  readonly label?: string;
  readonly labels: string[];
  readonly data: number[];
  readonly colors: PieChartResolvedColors;
  readonly options?: PieChartOptions;
}): ChartJSData => {
  const values = labels.map((_, index) => {
    const value = data[index];

    return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
  });

  const optionRecord: Record<string, unknown> | undefined =
    isRecord(options) ? options : undefined;

  const arc = getRecordConfig(getRecordConfig(optionRecord, 'elements'), 'arc');
  const pieDataset = getRecordConfig(getRecordConfig(optionRecord, 'datasets'), 'pie');

  const hasNativeColor =
    arc['backgroundColor'] !== undefined ||
    pieDataset['backgroundColor'] !== undefined ||
    optionRecord?.['backgroundColor'] !== undefined;

  const dataset: PieChartDataset = {
    label,
    data: values,
    ...(hasNativeColor
      ? {}
      : {
        backgroundColor: values.map((_, index) => getSeriesColor(colors, index)),
      }),
  };

  return {
    labels,
    datasets: [dataset],
  } as unknown as ChartJSData;
};

/**
 * Creates the native Chart.js options.
 *
 * Precedence: defaults -> semantic colors -> effect options -> consumer overrides.
 */
export const createPieChartOptions = ({
  element,
  options,
  colors,
  resolveLabelColor,
}: {
  readonly element: HTMLElement;
  readonly options?: PieChartOptions;
  readonly colors: PieChartResolvedColors;
  readonly resolveLabelColor?: (fill: string) => string;
}): ChartJSOptions => {
  const optionRecord: Record<string, unknown> | undefined =
    isRecord(options) ? options : undefined;

  const pluginOptions = getRecordConfig(optionRecord, 'plugins');
  const legendConfig = getRecordConfig(pluginOptions, 'legend');
  const legendLabelsConfig = getRecordConfig(legendConfig, 'labels');
  const legendFontConfig = getRecordConfig(legendLabelsConfig, 'font');
  const tooltipConfig = getRecordConfig(pluginOptions, 'tooltip');
  const tooltipCallbacksConfig = getRecordConfig(tooltipConfig, 'callbacks');
  const datalabelsConfig = getRecordConfig(pluginOptions, 'datalabels');
  const datalabelsFontConfig = getRecordConfig(datalabelsConfig, 'font');
  const crosshairConfig = getRecordConfig(pluginOptions, 'crosshair');
  const animationConfig = getRecordConfig(optionRecord, 'animation');
  const layoutConfig = getRecordConfig(optionRecord, 'layout');
  const hoverConfig = getRecordConfig(optionRecord, 'hover');
  const elementsConfig = getRecordConfig(optionRecord, 'elements');
  const arcConfig = getRecordConfig(elementsConfig, 'arc');
  const events = optionRecord?.['events'];

  const crosshairEnabled =
    options?.crosshair === true && !(Array.isArray(events) && events.length === 0);

  const useSliceContrast =
    resolveLabelColor !== undefined &&
    (datalabelsConfig['align'] === undefined || datalabelsConfig['align'] === 'center') &&
    (datalabelsConfig['anchor'] === undefined || datalabelsConfig['anchor'] === 'center');

  const {
    crosshair: _crosshair,
    boldLabels: _boldLabels,
    boldLegends: _boldLegends,
    isBoxVisible: _isBoxVisible,
    chartBackground: _chartBackground,
    plugins: _plugins,
    animation: _animation,
    layout: _layout,
    hover: _hover,
    elements: _elements,
    height: _height,
    ...chartOptions
  } = options ?? {};

  return {
    ...chartOptions,
    height: options?.height ?? `var(--pie-chart-height, ${PIE_CHART_CONFIG.defaultHeight})`,
    ...(options?.chartBackground !== undefined
      ? { chartBackground: resolveColor(getComputedStyle(element), options.chartBackground) }
      : {}),
    radius: optionRecord?.['radius'] ?? PIE_CHART_CONFIG.radius,
    responsive: true,
    maintainAspectRatio: false,

    layout: {
      padding: PIE_CHART_CONFIG.layoutPadding,
      ...layoutConfig,
    },

    hover: {
      mode: 'nearest',
      intersect: true,
      ...hoverConfig,
    },

    elements: {
      ...elementsConfig,
      arc: {
        ...(optionRecord?.['backgroundColor'] !== undefined
          ? { backgroundColor: optionRecord['backgroundColor'] }
          : {}),
        borderColor: optionRecord?.['borderColor'] ?? colors.border,
        borderWidth: optionRecord?.['borderWidth'] ?? PIE_CHART_CONFIG.borderWidth,
        borderRadius: optionRecord?.['borderRadius'] ?? PIE_CHART_CONFIG.borderRadius,
        hoverBorderColor: optionRecord?.['hoverBorderColor'] ?? colors.border,
        hoverBorderWidth:
          optionRecord?.['hoverBorderWidth'] ??
          arcConfig['borderWidth'] ??
          optionRecord?.['borderWidth'] ??
          PIE_CHART_CONFIG.borderWidth,
        hoverOffset: optionRecord?.['hoverOffset'] ?? PIE_CHART_CONFIG.hoverOffset,
        ...(optionRecord?.['spacing'] !== undefined
          ? { spacing: optionRecord['spacing'] }
          : {}),
        ...arcConfig,
      },
    },

    animation:
      optionRecord?.['animation'] === false
        ? false
        : {
          duration: PIE_CHART_CONFIG.animationDuration,
          easing: 'easeOutCubic',
          animateRotate: true,
          animateScale: true,
          ...animationConfig,
        },

    plugins: {
      ...pluginOptions,

      // The generic Cartesian and candlestick plugins must not also draw on a pie.
      crosshair: { enabled: false },
      candlestickCrosshair: { enabled: false },

      pieCrosshair: {
        color: colors.crosshair,
        lineWidth: PIE_CHART_CONFIG.crosshairWidth,
        lineDash: [...PIE_CHART_CONFIG.crosshairDash],
        showHorizontal: true,
        showVertical: true,
        ...crosshairConfig,
        enabled: crosshairEnabled,
      },

      legend:
        pluginOptions['legend'] === false
          ? false
          : {
            display: true,
            position: 'bottom',
            align: 'center',
            ...legendConfig,
            labels: {
              color: colors.label,
              boxWidth: PIE_CHART_CONFIG.legendBoxWidth,
              boxHeight: PIE_CHART_CONFIG.legendBoxHeight,
              padding: PIE_CHART_CONFIG.legendPadding,
              ...legendLabelsConfig,
              font: {
                size: PIE_CHART_CONFIG.labelFontSize,
                weight: options?.boldLegends ? 'bold' : 'normal',
                ...legendFontConfig,
              },
            },
          },

      tooltip:
        pluginOptions['tooltip'] === false
          ? false
          : {
            backgroundColor: colors.tooltipBackground,
            titleColor: colors.tooltipText,
            bodyColor: colors.tooltipText,
            footerColor: colors.tooltipText,
            borderColor: colors.tooltipBorder,
            borderWidth: PIE_CHART_CONFIG.tooltipBorderWidth,
            ...tooltipConfig,
            callbacks: {
              label: (context: TooltipItem<'pie'>) => {
                const percentage = getPercentage(
                  context.dataIndex,
                  context.dataset.data,
                  (index) => context.chart.getDataVisibility(index),
                );

                return `${context.label || 'Value'}: ${context.formattedValue} (${percentage}%)`;
              },
              ...tooltipCallbacksConfig,
            },
          },

      datalabels:
        pluginOptions['datalabels'] === false
          ? false
          : {
            display: true,
            color: useSliceContrast
              ? (context: Context) => {
                const fill: unknown = context.chart.getDatasetMeta(context.datasetIndex)
                  .data[context.dataIndex]?.options?.['backgroundColor'];

                return typeof fill === 'string' && resolveLabelColor
                  ? resolveLabelColor(fill)
                  : colors.label;
              }
              : colors.label,
            anchor: 'center',
            align: 'center',
            clamp: true,
            clip: false,
            formatter: (value: unknown, context: Context) => {
              if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return '';

              const percentage = getPercentage(
                context.dataIndex,
                context.dataset.data,
                (index) => context.chart.getDataVisibility(index),
              );

              return `${percentage}%`;
            },
            ...datalabelsConfig,
            font: {
              size: PIE_CHART_CONFIG.labelFontSize,
              weight: options?.boldLabels ? 'bold' : 'normal',
              ...datalabelsFontConfig,
            },
          },
    },

    // Never inherit Cartesian axes from the shared Chart.js renderer.
    scales: hiddenScales,
  } as unknown as ChartJSOptions;
};