import { isObject, safeTrim } from '@wci-tech/core-ui-premium';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  ChartJSData,
  ChartJSDataset,
  ChartJSOptions,
} from '@/components/chartjs/ChartJS.types';

import type {
  LineChartAppearance,
  LineChartColors,
  LineChartDataset,
  LineChartOptions,
  LineChartResolvedColors,
} from '../LineChart.types';

import { LINE_CHART_APPEARANCE_CONFIG, LINE_CHART_CONFIG } from './BaseLineChart.constants';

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

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): string[] =>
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

const resolveDatasetColor = (
  styles: CSSStyleDeclaration,
  color: string | undefined,
  fallback: string,
): string => (color ? resolveColor(styles, color) : fallback);

const getSeriesColor = (colors: LineChartResolvedColors, index: number): string => {
  const color = colors.series[index % colors.series.length];

  if (!color) {
    throw new Error('[LineChart] Unable to resolve series color.');
  }

  return color;
};

export const createLineChartData = ({
  labels,
  data,
  colors,
  rootElement,
  appearance,
}: {
  readonly labels: string[];
  readonly data: LineChartDataset[];
  readonly colors: LineChartResolvedColors;
  readonly rootElement: HTMLElement;
  readonly appearance: LineChartAppearance;
}): ChartJSData => {
  const styles = getComputedStyle(rootElement);

  return {
    labels: Array.from(labels),
    datasets: data.map<ChartJSDataset>((dataset, index) => {
      const fallbackColor = getSeriesColor(colors, index);
      const lineColor = resolveDatasetColor(styles, dataset.color, fallbackColor);
      const pointColor = resolveDatasetColor(styles, dataset.pointColor, lineColor);
      const resolvedAppearance = LINE_CHART_APPEARANCE_CONFIG[dataset.appearance ?? appearance];

      return {
        label: dataset.label,
        data: Array.from(dataset.data),
        borderDash: resolvedAppearance.borderDash,
        stepped: resolvedAppearance.stepped,
        tension: dataset.tension ?? resolvedAppearance.tension,
        borderColor: lineColor,
        backgroundColor: lineColor,
        borderWidth: dataset.borderWidth ?? LINE_CHART_CONFIG.borderWidth,
        fill: false,
        pointRadius: dataset.pointRadius ?? LINE_CHART_CONFIG.pointRadius,
        pointHoverRadius: dataset.pointHoverRadius ?? LINE_CHART_CONFIG.pointHoverRadius,
        pointBackgroundColor: pointColor,
        pointHoverBackgroundColor: pointColor,
        pointBorderColor: pointColor,
        pointHoverBorderColor: pointColor,
        pointBorderWidth: LINE_CHART_CONFIG.pointBorderWidth,
        pointHoverBorderWidth: LINE_CHART_CONFIG.pointHoverBorderWidth,
      };
    }),
  };
};

export const createLineChartOptions = ({
  options,
  colors,
}: {
  readonly options?: LineChartOptions;
  readonly colors: LineChartResolvedColors;
}): ChartJSOptions => {
  const optionRecord = isObject(options) ? options : undefined;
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
  const genericCrosshairConfig = getRecordConfig(pluginOptions, 'crosshair');
  const lineCrosshairConfig = getRecordConfig(pluginOptions, 'lineCrosshair');
  const interactionConfig = getRecordConfig(optionRecord, 'interaction');
  const crosshairEnabled = options?.crosshair === true;
  const layoutConfig = getRecordConfig(optionRecord, 'layout');
  const layoutPadding = getRecordConfig(layoutConfig, 'padding');
  // Preserve existing line-specific overrides through the shared crosshair plugin.
  const { lineCrosshair: _lineCrosshair, ...nativePlugins } = pluginOptions;

  const {
    crosshair: _crosshair,
    plugins: _plugins,
    scales: _scales,
    interaction: _interaction,
    boldLabels: _boldLabels,
    boldLegends: _boldLegends,
    showLegend: _showLegend,
    isBoxVisible: _isBoxVisible,
    layout: _layout,
    ...remainingOptions
  } = options ?? {};

  return {
    ...remainingOptions,
    height: options?.height ?? `var(--line-chart-height, ${LINE_CHART_CONFIG.defaultHeight})`,
    animation: {
      duration: LINE_CHART_CONFIG.animationDuration,
      easing: 'easeOutCubic',
      ...options?.animation,
    },
    responsive: true,
    maintainAspectRatio: false,
    layout: {
      ...layoutConfig,
      padding:
        typeof layoutConfig['padding'] === 'number'
          ? layoutConfig['padding']
          : { bottom: LINE_CHART_CONFIG.chartBottomPadding, ...layoutPadding },
    },
    interaction: {
      mode: crosshairEnabled ? 'index' : 'nearest',
      intersect: !crosshairEnabled,
      ...(crosshairEnabled ? { axis: 'x' } : {}),
      ...interactionConfig,
    },
    scales: {
      ...scalesConfig,
      x: {
        offset: false,
        ...xScaleConfig,
        border: {
          color: colors.axisLine,
          ...xBorderConfig,
        },
        grid: {
          display: false,
          color: colors.grid,
          ...xGridConfig,
        },
        ticks: {
          color: colors.axisText,
          autoSkip: false,
          minRotation: 0,
          maxRotation: 0,
          padding: LINE_CHART_CONFIG.xTickPadding,
          ...xTicksConfig,
          font: {
            weight: options?.boldLabels ? 'bold' : 'normal',
            ...(options?.fontSize?.x !== undefined ? { size: options.fontSize.x } : {}),
            ...getRecordConfig(xTicksConfig, 'font'),
          },
        },
      },
      y: {
        beginAtZero: true,
        ...yScaleConfig,
        border: {
          color: colors.axisLine,
          ...yBorderConfig,
        },
        grid: {
          color: colors.grid,
          ...yGridConfig,
        },
        ticks: {
          color: colors.axisText,
          ...yTicksConfig,
          font: {
            weight: options?.boldLabels ? 'bold' : 'normal',
            ...(options?.fontSize?.y !== undefined ? { size: options.fontSize.y } : {}),
            ...getRecordConfig(yTicksConfig, 'font'),
          },
        },
      },
    },
    plugins: {
      ...nativePlugins,
      crosshair: {
        color: lineCrosshairConfig['color'] ?? colors.axisText,
        lineWidth: lineCrosshairConfig['width'] ?? LINE_CHART_CONFIG.crosshairWidth,
        lineDash: lineCrosshairConfig['dash'] ?? Array.from(LINE_CHART_CONFIG.crosshairDash),
        showHorizontal: lineCrosshairConfig['showHorizontal'] ?? true,
        showVertical: lineCrosshairConfig['showVertical'] ?? true,
        ...genericCrosshairConfig,
        enabled: crosshairEnabled,
      },
      legend: {
        position: 'top',
        align: 'center',
        ...legendConfig,
        display:
          pluginOptions['legend'] === false
            ? false
            : (options?.showLegend ?? legendConfig['display'] === true),
        labels: {
          color: colors.axisText,
          ...legendLabelsConfig,
          font: {
            weight: options?.boldLegends ? 'bold' : 'normal',
            ...getRecordConfig(legendLabelsConfig, 'font'),
          },
        },
      },
      tooltip: {
        mode: crosshairEnabled ? 'index' : 'nearest',
        intersect: !crosshairEnabled,
        position: 'nearest',
        backgroundColor: colors.tooltipBackground,
        titleColor: colors.tooltipText,
        bodyColor: colors.tooltipText,
        footerColor: colors.tooltipText,
        borderColor: colors.tooltipBorder,
        borderWidth: 1,
        caretPadding: LINE_CHART_CONFIG.tooltipCaretPadding,
        ...tooltipConfig,
        ...(pluginOptions['tooltip'] === false ? { enabled: false } : {}),
        callbacks: {
          ...tooltipCallbacksConfig,
        },
      },
      datalabels: {
        display: false,
        ...datalabelsConfig,
        ...(pluginOptions['datalabels'] === false ? { display: false } : {}),
      },
    },
  };
};
