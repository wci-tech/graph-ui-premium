import { isFinite, isObject, isString, safeTrim } from '@wci-tech/core-ui-premium';
import type { Plugin, TooltipItem } from 'chart.js';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  ChartJSData,
  ChartJSDataset,
  ChartJSOptions,
} from '@/components/chartjs/ChartJS.types';

import type {
  RadarChartColors,
  RadarChartDataset,
  RadarChartOptions,
  RadarChartResolvedColors,
} from '../RadarChart.types';

import { RADAR_CHART_CONFIG } from './BaseRadarChart.constants';

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const getRecordConfig = (
  source: Record<string, unknown> | undefined,
  key: string,
): Record<string, unknown> => {
  const value = source?.[key];

  return isObject(value) ? value : {};
};

/**
 * Reads a required CSS custom property from the chart element.
 */
const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = safeTrim(styles.getPropertyValue(variableName));

  if (!value) {
    throw new Error(`[RadarChart] Missing required CSS variable "${variableName}".`);
  }

  return value;
};

/**
 * Resolves CSS variables before passing colors to Chart.js Canvas.
 */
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

  throw new Error(`[RadarChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

/**
 * Resolves all Radar Chart colors.
 *
 * Precedence:
 * consumer colors prop -> WCI chart tokens.
 */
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
  dataset: RadarChartDataset,
  index: number,
  colors: RadarChartResolvedColors,
  styles: CSSStyleDeclaration,
): string => {
  if (dataset.color) return resolveColor(styles, dataset.color);

  const color = colors.series[index % colors.series.length];

  if (!color) {
    throw new Error('[RadarChart] At least one series color is required.');
  }

  return resolveColor(styles, color);
};

const getAlphaColor = (
  color: string,
  alpha: number,
  context: CanvasRenderingContext2D | null | undefined,
): string => {
  // Canvas normalizes named colors, HSL and supported CSS color syntax.
  if (context) {
    context.fillStyle = '#000000';
    context.fillStyle = color;
    if (isString(context.fillStyle)) color = context.fillStyle;
  }

  const trimmedColor = safeTrim(color);
  const normalizedColor = /^#[0-9a-fA-F]{3,4}$/.test(trimmedColor)
    ? `#${Array.from(trimmedColor.slice(1), (character) => character + character).join('')}`
    : trimmedColor;

  if (/^#[0-9a-fA-F]{6}$/.test(normalizedColor)) {
    const alphaHex = Math.round(alpha * 255)
      .toString(16)
      .padStart(2, '0');

    return `${normalizedColor}${alphaHex}`;
  }

  if (/^#[0-9a-fA-F]{8}$/.test(normalizedColor)) {
    const alphaHex = Math.round(alpha * Number.parseInt(normalizedColor.slice(7), 16))
      .toString(16)
      .padStart(2, '0');

    return `${normalizedColor.slice(0, 7)}${alphaHex}`;
  }

  if (normalizedColor.startsWith('rgb(')) {
    return normalizedColor.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`);
  }

  if (normalizedColor.startsWith('rgba(')) {
    return normalizedColor.replace(
      /rgba\((.+),\s*([\d.]+)\)/,
      (_, channels: string, opacity: string) => `rgba(${channels}, ${Number(opacity) * alpha})`,
    );
  }

  return normalizedColor;
};

/**
 * Creates the final Chart.js Radar datasets.
 */
export const createRadarChartData = ({
  labels,
  data,
  colors,
  rootElement,
  options,
}: {
  readonly labels: string[];
  readonly data: RadarChartDataset[];
  readonly colors: RadarChartResolvedColors;
  readonly rootElement: HTMLElement;
  readonly options?: RadarChartOptions;
}): ChartJSData => {
  const styles = getComputedStyle(rootElement);
  const colorContext = rootElement.ownerDocument?.createElement('canvas').getContext('2d');
  const optionRecord: Record<string, unknown> | undefined = options;
  const elements = getRecordConfig(optionRecord, 'elements');
  const pointOptions = getRecordConfig(elements, 'point');
  const lineOptions = getRecordConfig(elements, 'line');
  const datasetOptions = getRecordConfig(getRecordConfig(optionRecord, 'datasets'), 'radar');

  const resolveNumericOption = (value: unknown, fallback: number): number =>
    isFinite(value) ? value : fallback;

  return {
    labels,
    datasets: data.map<ChartJSDataset>((dataset, index) => {
      const seriesColor = getSeriesColor(dataset, index, colors, styles);
      const pointColor = dataset.pointColor
        ? resolveColor(styles, dataset.pointColor)
        : seriesColor;

      return {
        ...dataset,
        data: Array.from(dataset.data, (value) => (isFinite(value) ? value : 0)),
        backgroundColor: getAlphaColor(
          seriesColor,
          RADAR_CHART_CONFIG.backgroundOpacity,
          colorContext,
        ),
        borderColor: seriesColor,
        borderWidth:
          dataset.borderWidth ??
          resolveNumericOption(
            datasetOptions['borderWidth'] ??
              lineOptions['borderWidth'] ??
              optionRecord?.['borderWidth'],
            RADAR_CHART_CONFIG.borderWidth,
          ),
        pointBackgroundColor: pointColor,
        pointBorderColor: pointColor,
        pointBorderWidth: RADAR_CHART_CONFIG.pointBorderWidth,
        pointHoverBackgroundColor: pointColor,
        pointHoverBorderColor: pointColor,
        pointHoverBorderWidth: RADAR_CHART_CONFIG.pointHoverBorderWidth,
        pointRadius:
          dataset.pointRadius ??
          resolveNumericOption(
            datasetOptions['pointRadius'] ??
              pointOptions['radius'] ??
              optionRecord?.['pointRadius'],
            RADAR_CHART_CONFIG.pointRadius,
          ),
        pointHoverRadius:
          dataset.pointHoverRadius ??
          resolveNumericOption(
            datasetOptions['pointHoverRadius'] ??
              pointOptions['hoverRadius'] ??
              optionRecord?.['pointHoverRadius'],
            dataset.pointRadius === undefined
              ? RADAR_CHART_CONFIG.pointHoverRadius
              : dataset.pointRadius === 0
                ? 0
                : dataset.pointRadius + 2,
          ),
      };
    }),
  };
};

interface RadarCrosshairOptions {
  readonly enabled?: boolean;
  readonly color?: string;
  readonly lineWidth?: number;
  readonly lineDash?: number[];
  readonly showHorizontal?: boolean;
  readonly showVertical?: boolean;
}

/**
 * Radar charts do not have Cartesian scales. Draw the crosshair directly
 * in the chart area, independently of tooltip or active point selection.
 */
export const createRadarCrosshairPlugin = (): Plugin => {
  let pointer: { x: number; y: number } | undefined;

  return {
    id: 'radarCrosshair',
    afterEvent: (_chart, args, options) => {
      const { x, y, type } = args.event;
      const config = options as RadarCrosshairOptions;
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
      if (!(options as RadarCrosshairOptions).enabled) pointer = undefined;
    },
    afterDatasetsDraw: (chart, _args, options) => {
      const config = options as RadarCrosshairOptions;

      if (!config.enabled || !pointer) return;

      const { ctx, chartArea } = chart;
      const { x, y } = pointer;

      if (x < chartArea.left || x > chartArea.right || y < chartArea.top || y > chartArea.bottom) {
        return;
      }

      ctx.save();
      ctx.strokeStyle = config.color ?? '#000000';
      ctx.lineWidth = config.lineWidth ?? RADAR_CHART_CONFIG.crosshairWidth;
      ctx.setLineDash(config.lineDash ?? [...RADAR_CHART_CONFIG.crosshairDash]);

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

/**
 * Creates the final Chart.js Radar options.
 *
 * Radar uses only the radial scale. Cartesian axis lines are hidden.
 */
export const createRadarChartOptions = ({
  options,
  colors,
  data,
  rootElement,
  crosshairColor,
}: {
  readonly options?: RadarChartOptions;
  readonly colors: RadarChartResolvedColors;
  readonly data: RadarChartDataset[];
  readonly rootElement: HTMLElement;
  readonly crosshairColor: string;
}): ChartJSOptions => {
  const optionRecord: Record<string, unknown> | undefined = options;

  const scalesConfig = getRecordConfig(optionRecord, 'scales');
  const rScaleConfig = getRecordConfig(scalesConfig, 'r');
  const angleLinesConfig = getRecordConfig(rScaleConfig, 'angleLines');
  const gridConfig = getRecordConfig(rScaleConfig, 'grid');
  const pointLabelsConfig = getRecordConfig(rScaleConfig, 'pointLabels');
  const pointLabelsFontConfig = getRecordConfig(pointLabelsConfig, 'font');
  const ticksConfig = getRecordConfig(rScaleConfig, 'ticks');

  const pluginOptions = getRecordConfig(optionRecord, 'plugins');
  const legendConfig = getRecordConfig(pluginOptions, 'legend');
  const legendLabelsConfig = getRecordConfig(legendConfig, 'labels');
  const legendLabelsFontConfig = getRecordConfig(legendLabelsConfig, 'font');
  const tooltipConfig = getRecordConfig(pluginOptions, 'tooltip');
  const tooltipCallbacksConfig = getRecordConfig(tooltipConfig, 'callbacks');
  const datalabelsConfig = getRecordConfig(pluginOptions, 'datalabels');
  const crosshairConfig = getRecordConfig(pluginOptions, 'crosshair');
  const layoutConfig = getRecordConfig(optionRecord, 'layout');
  const paddingConfig = getRecordConfig(layoutConfig, 'padding');
  const animationConfig = getRecordConfig(optionRecord, 'animation');
  const interactionConfig = getRecordConfig(optionRecord, 'interaction');

  const events = optionRecord?.['events'];
  const crosshairEnabled =
    options?.crosshair === true && !(Array.isArray(events) && events.length === 0);

  const range = data.reduce(
    (current, dataset) =>
      dataset.data.reduce(
        (bounds, value) =>
          isFinite(value)
            ? { min: Math.min(bounds.min, value), max: Math.max(bounds.max, value) }
            : bounds,
        current,
      ),
    { min: 0, max: Number(RADAR_CHART_CONFIG.minimumMaxValue) },
  );
  const min = range.min;
  const max = Math.ceil(range.max * RADAR_CHART_CONFIG.maxValueScale);

  const {
    crosshair: _crosshair,
    boldLabels: _boldLabels,
    boldLegends: _boldLegends,
    showLegend: _showLegend,
    plugins: _plugins,
    scales: _scales,
    interaction: _interaction,
    isBoxVisible: _isBoxVisible,
    chartBackground: _chartBackground,
    animation: _animation,
    height: _height,
    layout: _layout,
    ...remainingOptions
  } = options ?? {};

  return {
    ...remainingOptions,
    height: options?.height ?? `var(--radar-chart-height, ${RADAR_CHART_CONFIG.defaultHeight})`,
    ...(options?.chartBackground !== undefined
      ? { chartBackground: resolveColor(getComputedStyle(rootElement), options.chartBackground) }
      : {}),
    animation:
      optionRecord?.['animation'] === false
        ? false
        : {
            duration: RADAR_CHART_CONFIG.animationDuration,
            easing: 'easeOutCubic',
            ...animationConfig,
          },
    layout: {
      ...layoutConfig,
      padding:
        typeof layoutConfig['padding'] === 'number'
          ? layoutConfig['padding']
          : { ...RADAR_CHART_CONFIG.layoutPadding, ...paddingConfig },
    },
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'nearest',
      intersect: true,
      axis: 'xy',
      ...interactionConfig,
    },
    scales: {
      ...scalesConfig,
      r: {
        min,
        max,
        ...rScaleConfig,
        angleLines: {
          display: false,
          color: colors.axisLine,
          ...angleLinesConfig,
        },
        grid: {
          display: true,
          color: colors.grid,
          ...gridConfig,
        },
        pointLabels: {
          color: colors.axisText,
          padding: RADAR_CHART_CONFIG.labelPadding,
          ...pointLabelsConfig,
          font: {
            size: RADAR_CHART_CONFIG.labelFontSize,
            weight: options?.boldLabels ? 'bold' : 'normal',
            ...pointLabelsFontConfig,
          },
        },
        ticks: {
          color: colors.axisText,
          backdropColor: 'transparent',
          display: false,
          ...(ticksConfig['stepSize'] === undefined
            ? { count: RADAR_CHART_CONFIG.splitNumber + 1 }
            : {}),
          ...ticksConfig,
        },
        border: {
          display: false,
        },
      },
      x: {
        display: false,
        grid: {
          display: false,
          drawOnChartArea: false,
          drawTicks: false,
        },
        border: {
          display: false,
        },
        ticks: {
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
        border: {
          display: false,
        },
        ticks: {
          display: false,
        },
      },
    },
    plugins: {
      ...pluginOptions,
      crosshair: { enabled: false },
      candlestickCrosshair: { enabled: false },
      radarCrosshair: {
        color: crosshairColor,
        lineWidth: RADAR_CHART_CONFIG.crosshairWidth,
        lineDash: [...RADAR_CHART_CONFIG.crosshairDash],
        ...crosshairConfig,
        enabled: crosshairEnabled,
      },
      legend: {
        display: options?.showLegend ?? true,
        position: 'bottom',
        align: 'center',
        ...legendConfig,
        ...(pluginOptions['legend'] === false ? { display: false } : {}),
        labels: {
          color: colors.axisText,
          usePointStyle: true,
          pointStyle: 'circle',
          boxWidth: RADAR_CHART_CONFIG.legend.boxWidth,
          boxHeight: RADAR_CHART_CONFIG.legend.boxHeight,
          padding: RADAR_CHART_CONFIG.legend.padding,
          ...legendLabelsConfig,
          font: {
            size: RADAR_CHART_CONFIG.labelFontSize,
            weight: options?.boldLegends ? 'bold' : 'normal',
            ...legendLabelsFontConfig,
          },
        },
      },
      tooltip: {
        enabled: true,
        mode: 'nearest',
        intersect: true,
        position: 'nearest',
        caretPadding: RADAR_CHART_CONFIG.tooltipCaretPadding,
        backgroundColor: colors.tooltipBackground,
        titleColor: colors.tooltipText,
        bodyColor: colors.tooltipText,
        footerColor: colors.tooltipText,
        borderColor: colors.tooltipBorder,
        borderWidth: RADAR_CHART_CONFIG.tooltipBorderWidth,
        ...tooltipConfig,
        ...(pluginOptions['tooltip'] === false ? { enabled: false } : {}),
        callbacks: {
          label: (context: TooltipItem<'radar'>) => {
            const datasetLabel = context.dataset.label ?? 'Dataset';

            return `${datasetLabel}: ${context.formattedValue}`;
          },
          ...tooltipCallbacksConfig,
        },
      },
      datalabels: {
        display: false,
        ...datalabelsConfig,
        ...(pluginOptions['datalabels'] === false ? { display: false } : {}),
      },
    },
  } as unknown as ChartJSOptions;
};
