import { isFinite, isObject, safeTrim } from '@wci-tech/core-ui-premium';
import type { TooltipItem } from 'chart.js';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  ChartJSData,
  ChartJSDataset,
  ChartJSOptions,
} from '@/components/chartjs/ChartJS.types';

import type {
  BubbleChartColors,
  BubbleChartDataset,
  BubbleChartOptions,
  BubbleChartResolvedColors,
} from '../BubbleChart.types';

import { BUBBLE_CHART_CONFIG } from './BaseBubbleChart.constants';

export type BubbleValue = [x: number, y: number, value: number];

export const resolveBubbleSizeMultiplier = (value: unknown): number =>
  isFinite(value) && value > 0 ? value : BUBBLE_CHART_CONFIG.sizeMultiplier;

export const getBubbleDiameter = (value: number, multiplier: number): number =>
  Math.sqrt(Math.max(value, 0)) * multiplier;

export const toBubbleValues = (data: readonly unknown[]): BubbleValue[] =>
  data.reduce<BubbleValue[]>((points, point) => {
    if (Array.isArray(point)) {
      const [x, y, value] = point;

      if (isFinite(x) && isFinite(y) && isFinite(value)) {
        points.push([x, y, value]);
      }
    } else if (
      isObject(point) &&
      isFinite(point['x']) &&
      isFinite(point['y']) &&
      isFinite(point['r'])
    ) {
      points.push([point['x'], point['y'], point['r']]);
    }

    return points;
  }, []);

export const getBubbleFillColor = (color: string, opacity: number): string => {
  const value = safeTrim(color);

  if (/^#[0-9a-f]{3,4}$/i.test(value)) {
    const [r, g, b] = value.slice(1);
    return getBubbleFillColor(`#${r}${r}${g}${g}${b}${b}`, opacity);
  }

  if (/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(value)) {
    return `rgba(${parseInt(value.slice(1, 3), 16)}, ${parseInt(value.slice(3, 5), 16)}, ${parseInt(value.slice(5, 7), 16)}, ${opacity})`;
  }

  const rgb = value.match(/^rgba?\(\s*([^,]+),\s*([^,]+),\s*([^,)]+)(?:,\s*[^)]+)?\)$/i);

  if (rgb) {
    return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${opacity})`;
  }

  return value;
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
    throw new Error(`[BubbleChart] Missing required CSS variable "${variableName}".`);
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

  throw new Error(`[BubbleChart] Unable to resolve CSS color variable "${variableName}".`);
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

export const resolveBubbleChartColors = (
  element: HTMLElement,
  colors?: BubbleChartColors,
): BubbleChartResolvedColors => {
  const styles = getComputedStyle(element);

  return {
    series: colors?.series?.length
      ? colors.series.map((color) => resolveColor(styles, color))
      : resolveDefaultSeriesColors(styles),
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

const getSeriesColor = (
  dataset: BubbleChartDataset,
  index: number,
  colors: BubbleChartResolvedColors,
  styles: CSSStyleDeclaration,
): string => {
  if (dataset.color) {
    return resolveColor(styles, dataset.color);
  }

  const color = colors.series[index % colors.series.length];

  if (!color) {
    throw new Error('[BubbleChart] At least one series color is required.');
  }

  return resolveColor(styles, color);
};

export const createBubbleChartData = ({
  data,
  colors,
  rootElement,
}: {
  readonly data: BubbleChartDataset[];
  readonly colors: BubbleChartResolvedColors;
  readonly rootElement: HTMLElement;
}): ChartJSData => {
  const styles = getComputedStyle(rootElement);

  return {
    datasets: data.map<ChartJSDataset>((dataset, index) => {
      const color = getSeriesColor(dataset, index, colors, styles);
      const borderColor = dataset.borderColor ? resolveColor(styles, dataset.borderColor) : color;

      return {
        type: 'bubble',
        label: dataset.label,
        data: Array.from(dataset.data),
        backgroundColor: getBubbleFillColor(color, BUBBLE_CHART_CONFIG.backgroundOpacity),
        borderColor,
        borderWidth: dataset.borderWidth ?? BUBBLE_CHART_CONFIG.borderWidth,
        clip: false,
        parsing: true,
      };
    }),
  };
};

export const createBubbleChartOptions = ({
  options,
  colors,
}: {
  readonly options?: BubbleChartOptions;
  readonly colors: BubbleChartResolvedColors;
}): ChartJSOptions => {
  const optionRecord = isObject(options) ? options : undefined;

  const scalesConfig = getRecordConfig(optionRecord, 'scales');
  const xScaleConfig = getRecordConfig(scalesConfig, 'x');
  const yScaleConfig = getRecordConfig(scalesConfig, 'y');

  const xTitleConfig = getRecordConfig(xScaleConfig, 'title');
  const yTitleConfig = getRecordConfig(yScaleConfig, 'title');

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
  const layoutConfig = getRecordConfig(optionRecord, 'layout');
  const animationsConfig = getRecordConfig(optionRecord, 'animations');
  const animationConfig = getRecordConfig(optionRecord, 'animation');

  const xFontSize = options?.fontSize?.x;
  const yFontSize = options?.fontSize?.y;
  const crosshairEnabled = options?.crosshair === true;
  const labelWeight = options?.boldLabels ? 'bold' : 'normal';

  return {
    ...options,
    height: options?.height ?? BUBBLE_CHART_CONFIG.height,
    responsive: true,
    maintainAspectRatio: false,
    animation: {
      duration: BUBBLE_CHART_CONFIG.animationDuration,
      easing: 'easeOutCubic',
      ...animationConfig,
    },

    layout: {
      padding: BUBBLE_CHART_CONFIG.layoutPadding,
      ...layoutConfig,
    },

    interaction: {
      mode: 'nearest',
      intersect: !crosshairEnabled,
      ...interactionConfig,
    },

    scales: {
      ...scalesConfig,
      x: {
        ...xScaleConfig,
        type: 'linear',
        grace: BUBBLE_CHART_CONFIG.axisGrace,
        title: {
          display: Boolean(options?.xAxisTitle),
          text: options?.xAxisTitle,
          color: colors.axisText,
          ...xTitleConfig,
          font: {
            weight: labelWeight,
            ...(xFontSize !== undefined ? { size: xFontSize } : {}),
            ...getRecordConfig(xTitleConfig, 'font'),
          },
        },
        grid: {
          color: colors.grid,
          ...xGridConfig,
        },
        border: {
          color: colors.axisLine,
          dash: [4, 4],
          ...xBorderConfig,
        },
        ticks: {
          color: colors.axisText,
          ...xTicksConfig,
          font: {
            weight: labelWeight,
            ...(xFontSize !== undefined ? { size: xFontSize } : {}),
            ...getRecordConfig(xTicksConfig, 'font'),
          },
        },
      },
      y: {
        ...yScaleConfig,
        type: 'linear',
        grace: BUBBLE_CHART_CONFIG.axisGrace,
        title: {
          display: Boolean(options?.yAxisTitle),
          text: options?.yAxisTitle,
          color: colors.axisText,
          ...yTitleConfig,
          font: {
            weight: labelWeight,
            ...(yFontSize !== undefined ? { size: yFontSize } : {}),
            ...getRecordConfig(yTitleConfig, 'font'),
          },
        },
        grid: {
          color: colors.grid,
          ...yGridConfig,
        },
        border: {
          color: colors.axisLine,
          dash: [4, 4],
          ...yBorderConfig,
        },
        ticks: {
          color: colors.axisText,
          ...yTicksConfig,
          font: {
            weight: labelWeight,
            ...(yFontSize !== undefined ? { size: yFontSize } : {}),
            ...getRecordConfig(yTicksConfig, 'font'),
          },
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
          color: colors.axisText,
          ...BUBBLE_CHART_CONFIG.legend,
          usePointStyle: true,
          pointStyle: 'circle',
          ...legendLabelsConfig,
          font: {
            weight: options?.boldLegends ? 'bold' : 'normal',
            ...getRecordConfig(legendLabelsConfig, 'font'),
          },
        },
      },
      tooltip: {
        mode: 'nearest',
        intersect: !crosshairEnabled,
        position: 'nearest',
        caretPadding: BUBBLE_CHART_CONFIG.tooltipCaretPadding,
        backgroundColor: colors.tooltipBackground,
        titleColor: colors.tooltipText,
        bodyColor: colors.tooltipText,
        footerColor: colors.tooltipText,
        borderColor: colors.tooltipBorder,
        borderWidth: 1,
        ...tooltipConfig,
        callbacks: {
          label: (context: TooltipItem<'bubble'>) => {
            const datasetLabel = context.dataset.label ?? 'Dataset';
            const raw = context.raw;

            if (isObject(raw)) {
              const x = raw['x'];
              const y = raw['y'];
              const r = raw['r'];

              if (isFinite(x) && isFinite(y) && isFinite(r)) {
                const value = raw['value'];
                return `${datasetLabel}: X: ${x}, Y: ${y}, Value: ${isFinite(value) ? value : r}`;
              }
            }

            return datasetLabel;
          },
          ...tooltipCallbacksConfig,
        },
      },
      datalabels: {
        display: false,
        ...datalabelsConfig,
      },
    },

    animations: {
      numbers: {
        type: 'number',
        properties: ['x', 'y', 'r'],
      },
      show: {
        animations: {
          r: {
            from: 0,
          },
        },
      },
      ...animationsConfig,
    },

    onClick: options?.['onClick'],
  };
};
