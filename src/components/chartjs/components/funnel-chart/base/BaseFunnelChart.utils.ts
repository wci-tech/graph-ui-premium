import type { Chart, ChartEvent, LegendElement, LegendItem, Plugin, TooltipItem } from 'chart.js';
import type { TrapezoidElement } from 'chartjs-chart-funnel';
import type { Context } from 'chartjs-plugin-datalabels';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type { ChartJSData, ChartJSOptions } from '@/components/chartjs/ChartJS.types';

import type {
  FunnelChartAlignment,
  FunnelChartColors,
  FunnelChartOptions,
  FunnelChartResolvedColors,
} from '../FunnelChart.types';

import { FUNNEL_CHART_CONFIG } from './BaseFunnelChart.constants';

type FunnelChartDataset = {
  readonly label: string;
  readonly data: number[];
  readonly backgroundColor: string[];
  readonly borderColor: string[];
  readonly borderWidth: number;
  readonly hoverOffset: number;
  readonly align?: FunnelChartAlignment;
};

type FunnelLabelContext = {
  readonly chart: {
    readonly data: {
      readonly labels?: unknown[];
      readonly datasets: {
        readonly data: unknown[];
      }[];
    };
  };
  readonly dataIndex: number;
};

type FunnelCrosshairOptions = {
  readonly enabled?: boolean;
  readonly horizontal?: boolean;
  readonly color?: string;
  readonly width?: number;
  readonly dash?: number[];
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

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = styles.getPropertyValue(variableName).trim();

  if (!value) {
    throw new Error(`[FunnelChart] Missing required CSS variable "${variableName}".`);
  }

  return value;
};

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

  throw new Error(`[FunnelChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

/**
 * Resolves semantic colors against the chart's CSS tokens.
 *
 * @param element - Chart wrapper element.
 * @param colors - Optional native chart colors.
 * @returns Resolved colors for the canvas renderer.
 */
export const resolveFunnelChartColors = (
  element: HTMLElement,
  colors?: FunnelChartColors,
): FunnelChartResolvedColors => {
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

const getPercentage = (value: number, values: number[]): number => {
  const maxValue = values.reduce((max, item) => Math.max(max, item), 0);

  if (!Number.isFinite(value) || !Number.isFinite(maxValue) || maxValue <= 0) return 0;
  if (maxValue <= 1) return Math.round(value * 100);

  return Math.round((value / maxValue) * 100);
};

const formatFunnelLabel = (value: unknown, context: FunnelLabelContext): string => {
  const label = context.chart.data.labels?.[context.dataIndex];
  const rawData = context.chart.data.datasets[0]?.data ?? [];
  const numericData = rawData.map(Number).filter(Number.isFinite);

  return `${String(label ?? '')}\n${getPercentage(Number(value), numericData)}%`;
};

const isHorizontalFunnel = (options?: FunnelChartOptions): boolean =>
  options?.horizontal ?? options?.['indexAxis'] === 'x';

const getDatasetBackgroundColors = (
  backgroundColor: unknown,
  fallbackColors: string[],
): string[] => {
  if (Array.isArray(backgroundColor) && backgroundColor.length) {
    return backgroundColor.map(String);
  }

  if (typeof backgroundColor === 'string') {
    return [backgroundColor];
  }

  return fallbackColors;
};

const useNativeDataLabels = (options?: FunnelChartOptions): boolean => {
  const plugins = getRecordConfig(isRecord(options) ? options : undefined, 'plugins');

  return isHorizontalFunnel(options) || isRecord(plugins['datalabels']);
};

export const funnelCrosshairPlugin: Plugin<'funnel'> = {
  id: 'funnelCrosshair',
  afterDatasetsDraw: (chart) => {
    const plugins = isRecord(chart.options.plugins) ? chart.options.plugins : undefined;
    const config = getRecordConfig(plugins, 'funnelCrosshair') as FunnelCrosshairOptions;

    if (config.enabled !== true) return;

    const activeElement = chart.getActiveElements()[0]?.element;

    if (!activeElement) return;

    const { ctx, chartArea } = chart;
    const chartCenterX = chartArea.left + (chartArea.right - chartArea.left) / 2;
    const chartCenterY = chartArea.top + (chartArea.bottom - chartArea.top) / 2;
    const horizontal = config.horizontal ?? false;
    const crosshairX = horizontal ? activeElement.x : chartCenterX;
    const crosshairY = horizontal ? chartCenterY : activeElement.y;

    ctx.save();
    ctx.strokeStyle = config.color ?? '#000000';
    ctx.lineWidth = config.width ?? FUNNEL_CHART_CONFIG.crosshairWidth;
    ctx.setLineDash(config.dash ?? Array.from(FUNNEL_CHART_CONFIG.crosshairDash));
    ctx.beginPath();
    ctx.moveTo(chartArea.left, crosshairY);
    ctx.lineTo(chartArea.right, crosshairY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(crosshairX, chartArea.top);
    ctx.lineTo(crosshairX, chartArea.bottom);
    ctx.stroke();
    ctx.restore();
  },
};

/**
 * Creates the native single-series funnel without mutating normalized data.
 */
export const createFunnelChartData = ({
  labels,
  data,
  label,
  color,
  rootElement,
  colors,
  options,
}: {
  readonly labels: string[];
  readonly data: number[];
  readonly label?: string;
  readonly color?: string;
  readonly rootElement: HTMLElement;
  readonly colors: FunnelChartResolvedColors;
  readonly options?: FunnelChartOptions;
}): ChartJSData => {
  const seriesColor = color ? resolveColor(getComputedStyle(rootElement), color) : undefined;
  if (!seriesColor && colors.series.length === 0) {
    throw new Error('[FunnelChart] At least one series color is required.');
  }

  const dataset: FunnelChartDataset = {
    label: label || FUNNEL_CHART_CONFIG.name,
    data: Array.from(data),
    backgroundColor: data.map((_, index) => {
      const fill = seriesColor ?? colors.series[index % colors.series.length];
      if (!fill) throw new Error('[FunnelChart] At least one series color is required.');
      return fill;
    }),
    borderColor: data.map(() => colors.axisLine),
    borderWidth: FUNNEL_CHART_CONFIG.borderWidth,
    hoverOffset: FUNNEL_CHART_CONFIG.hoverOffset,
    align: options?.align ?? options?.funnelAlign ?? 'center',
  };

  return {
    labels: Array.from(labels),
    datasets: [dataset],
  } as unknown as ChartJSData;
};

export const createFunnelChartOptions = ({
  options,
  colors,
  rootElement,
  resolveLabelColor,
}: {
  readonly options?: FunnelChartOptions;
  readonly colors: FunnelChartResolvedColors;
  readonly rootElement: HTMLElement;
  readonly resolveLabelColor: (fill: string) => string;
}): ChartJSOptions => {
  const optionRecord: Record<string, unknown> | undefined = isRecord(options) ? options : undefined;
  const pluginOptions = getRecordConfig(optionRecord, 'plugins');
  const datalabelsConfig = getRecordConfig(pluginOptions, 'datalabels');
  const tooltipConfig = getRecordConfig(pluginOptions, 'tooltip');
  const legendConfig = getRecordConfig(pluginOptions, 'legend');
  const legendLabelsConfig = getRecordConfig(legendConfig, 'labels');
  const tooltipCallbacksConfig = getRecordConfig(tooltipConfig, 'callbacks');
  const layoutConfig = getRecordConfig(optionRecord, 'layout');
  const funnelCrosshairConfig = getRecordConfig(pluginOptions, 'funnelCrosshair');
  const scalesConfig = getRecordConfig(optionRecord, 'scales');
  const xScaleConfig = getRecordConfig(scalesConfig, 'x');
  const yScaleConfig = getRecordConfig(scalesConfig, 'y');
  const horizontal = isHorizontalFunnel(options);

  const {
    crosshair = false,
    showLegend,
    boldLegends = false,
    boldLabels,
    showDataLabels,
    align: _align,
    funnelAlign: _funnelAlign,
    horizontal: _horizontal,
    chartBackground: _chartBackground,
    isBoxVisible: _isBoxVisible,
    height: _height,
    plugins: _plugins,
    scales: _scales,
    interaction: _interaction,
    layout: _layout,
    ...remainingOptions
  } = options ?? {};

  const events = optionRecord?.['events'];
  const crosshairEnabled =
    crosshair === true &&
    pluginOptions['funnelCrosshair'] !== false &&
    !(Array.isArray(events) && events.length === 0) &&
    pluginOptions['tooltip'] !== false &&
    tooltipConfig['enabled'] !== false;
  const legendVisible =
    pluginOptions['legend'] !== false &&
    (showLegend ?? (typeof legendConfig['display'] === 'boolean' ? legendConfig['display'] : true));
  const nativeDataLabels = useNativeDataLabels(options);

  return {
    ...remainingOptions,
    height: options?.height ?? `var(--funnel-chart-height, ${FUNNEL_CHART_CONFIG.defaultHeight})`,
    ...(options?.chartBackground !== undefined
      ? { chartBackground: resolveColor(getComputedStyle(rootElement), options.chartBackground) }
      : {}),
    ...(optionRecord?.['animation'] === false
      ? {}
      : {
          animation: {
            duration: FUNNEL_CHART_CONFIG.animationDuration,
            easing: 'easeOutCubic' as const,
            ...getRecordConfig(optionRecord, 'animation'),
          },
        }),
    indexAxis: horizontal ? 'x' : 'y',
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'nearest',
      intersect: true,
      axis: 'xy',
      ...getRecordConfig(optionRecord, 'interaction'),
    },
    layout: {
      ...layoutConfig,
      padding:
        typeof layoutConfig['padding'] === 'number'
          ? layoutConfig['padding']
          : {
              ...FUNNEL_CHART_CONFIG.layoutPadding,
              ...getRecordConfig(layoutConfig, 'padding'),
            },
    },
    plugins: {
      ...pluginOptions,
      funnelCrosshair:
        pluginOptions['funnelCrosshair'] === false
          ? false
          : {
              horizontal,
              color: colors.axisText,
              width: FUNNEL_CHART_CONFIG.crosshairWidth,
              dash: Array.from(FUNNEL_CHART_CONFIG.crosshairDash),
              ...funnelCrosshairConfig,
              enabled: crosshairEnabled,
            },
      legend: {
        position: 'bottom',
        align: 'center',
        onClick: (
          _event: ChartEvent,
          legendItem: LegendItem,
          legend: LegendElement<'funnel'>,
        ): void => {
          const dataIndex = legendItem.index;

          if (typeof dataIndex !== 'number') return;

          const chart = legend.chart;

          chart.toggleDataVisibility(dataIndex);
          chart.update();
        },
        ...legendConfig,
        display: legendVisible,
        labels: {
          usePointStyle: true,
          boxWidth: FUNNEL_CHART_CONFIG.legendBoxWidth,
          boxHeight: FUNNEL_CHART_CONFIG.legendBoxHeight,
          padding: FUNNEL_CHART_CONFIG.legendPadding,
          color: colors.axisText,
          generateLabels: (chart: Chart<'funnel'>): LegendItem[] => {
            const labels = chart.data.labels ?? [];
            const dataset = chart.data.datasets[0];
            const datasetColors = getDatasetBackgroundColors(
              dataset?.backgroundColor,
              colors.series,
            );

            return labels.map((label: unknown, dataIndex: number): LegendItem => {
              const color = datasetColors[dataIndex % datasetColors.length];

              return {
                text: String(label ?? ''),
                fillStyle: color,
                strokeStyle: color,
                lineWidth: 0,
                pointStyle: 'circle',
                fontColor:
                  typeof legendLabelsConfig['color'] === 'string'
                    ? legendLabelsConfig['color']
                    : colors.axisText,
                hidden: !chart.getDataVisibility(dataIndex),
                datasetIndex: 0,
                index: dataIndex,
              };
            });
          },
          ...legendLabelsConfig,
          font: {
            size: FUNNEL_CHART_CONFIG.legendFontSize,
            weight: boldLegends ? 'bold' : 'normal',
            ...getRecordConfig(legendLabelsConfig, 'font'),
          },
        },
      },
      tooltip: {
        enabled: true,
        displayColors: true,
        backgroundColor: colors.tooltipBackground,
        borderColor: colors.tooltipBorder,
        borderWidth: 1,
        titleColor: colors.tooltipText,
        bodyColor: colors.tooltipText,
        footerColor: colors.tooltipText,
        ...tooltipConfig,
        ...(pluginOptions['tooltip'] === false ? { enabled: false } : {}),
        callbacks: {
          title: (items: TooltipItem<'funnel'>[]): string => items[0]?.label ?? '',
          label: (context: TooltipItem<'funnel'>): string => {
            const value = Number(context.raw);
            const formatted = Number.isFinite(value)
              ? value.toLocaleString()
              : String(context.raw ?? '');

            return `${context.dataset.label ?? FUNNEL_CHART_CONFIG.name}: ${formatted}`;
          },
          ...tooltipCallbacksConfig,
        },
      },
      datalabels:
        pluginOptions['datalabels'] === false
          ? false
          : {
              display: nativeDataLabels && (showDataLabels ?? true),
              color: (context: Context) => {
                const fill = getDatasetBackgroundColors(
                  context.dataset.backgroundColor,
                  colors.series,
                );
                return resolveLabelColor(
                  fill[context.dataIndex % fill.length] ?? colors.tooltipText,
                );
              },
              anchor:
                (options?.align ?? options?.funnelAlign ?? 'center') === 'center'
                  ? 'start'
                  : 'center',
              align: 'center',
              textAlign: 'center',
              formatter: formatFunnelLabel,
              ...datalabelsConfig,
              font: {
                weight: boldLabels ? 'bold' : 'normal',
                size: FUNNEL_CHART_CONFIG.labelFontSize,
                lineHeight: 1.2,
                ...getRecordConfig(datalabelsConfig, 'font'),
              },
            },
    },
    scales: {
      ...scalesConfig,
      x: {
        display: false,
        ...xScaleConfig,
        grid: {
          display: false,
          drawTicks: false,
          color: colors.grid,
          ...getRecordConfig(xScaleConfig, 'grid'),
        },
        border: {
          display: false,
          color: colors.axisLine,
          ...getRecordConfig(xScaleConfig, 'border'),
        },
        ticks: {
          display: false,
          color: colors.axisText,
          ...getRecordConfig(xScaleConfig, 'ticks'),
        },
      },
      y: {
        display: false,
        ...yScaleConfig,
        grid: {
          display: false,
          drawTicks: false,
          color: colors.grid,
          ...getRecordConfig(yScaleConfig, 'grid'),
        },
        border: {
          display: false,
          color: colors.axisLine,
          ...getRecordConfig(yScaleConfig, 'border'),
        },
        ticks: {
          display: false,
          color: colors.axisText,
          ...getRecordConfig(yScaleConfig, 'ticks'),
        },
      },
    },
  };
};

export const createFunnelChartCenterLabelPlugin = ({
  options,
  colors,
  resolveLabelColor,
}: {
  readonly options?: FunnelChartOptions;
  readonly colors: FunnelChartResolvedColors;
  readonly resolveLabelColor: (fill: string) => string;
}): Plugin<'funnel'> => ({
  id: 'funnelVerticalCenterLabels',
  afterDatasetsDraw: (chart) => {
    const plugins = getRecordConfig(isRecord(options) ? options : undefined, 'plugins');

    if (
      useNativeDataLabels(options) ||
      options?.showDataLabels === false ||
      plugins['datalabels'] === false
    )
      return;

    const { ctx } = chart;
    const labels = chart.data.labels ?? [];
    const dataset = chart.data.datasets[0];
    const data = dataset?.data ?? [];
    const numericData = data.map(Number).filter(Number.isFinite);
    const fills = getDatasetBackgroundColors(dataset?.backgroundColor, colors.series);
    const meta = chart.getDatasetMeta(0);

    if (!chart.isDatasetVisible(0)) return;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${options?.boldLabels ? '700' : '400'} ${FUNNEL_CHART_CONFIG.labelFontSize}px sans-serif`;

    meta.data.forEach((element, index) => {
      if (!chart.getDataVisibility(index)) return;

      const value = Number(data[index]);

      if (!Number.isFinite(value)) return;

      const { x, y, base } = (element as TrapezoidElement).getProps(['x', 'y', 'base'], false);

      if (typeof x !== 'number' || typeof y !== 'number' || typeof base !== 'number') {
        return;
      }

      const alignment = options?.align ?? options?.funnelAlign ?? 'center';
      const halfWidth = Math.abs(x - base) / 2;

      const centerX =
        alignment === 'left' ? base + halfWidth : alignment === 'right' ? base - halfWidth : base;

      const percentage = getPercentage(value, numericData);
      const label = String(labels[index] ?? '');
      const halfLineHeight = FUNNEL_CHART_CONFIG.labelLineHeight / 2;

      ctx.fillStyle = resolveLabelColor(fills[index % fills.length] ?? colors.tooltipText);
      ctx.fillText(label, centerX, y - halfLineHeight);
      ctx.fillText(`${percentage}%`, centerX, y + halfLineHeight);
    });

    ctx.restore();
  },
});
