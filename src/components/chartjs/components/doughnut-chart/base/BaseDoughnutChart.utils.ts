import { isObject, isString, safeTrim } from '@wci-tech/core-ui-premium';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type { ChartJSData, ChartJSOptions } from '@/components/chartjs/ChartJS.types';

import type {
  DoughnutChartColors,
  DoughnutChartOptions,
  DoughnutChartResolvedColors,
  DoughnutChartSeries,
} from '../DoughnutChart.types';

import { DOUGHNUT_CHART_CONFIG } from './BaseDoughnutChart.constants';

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

type DoughnutChartDataset = {
  readonly label: string;
  readonly data: number[];
  readonly backgroundColor: string[];
  readonly borderColor: string[];
  readonly borderWidth: number;
  readonly hoverOffset: number;
};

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
    throw new Error(`[DoughnutChart] Missing required CSS variable "${variableName}".`);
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

  throw new Error(`[DoughnutChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

const resolveSeriesColors = (styles: CSSStyleDeclaration, colors?: string[]): string[] =>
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

export const resolveDoughnutChartColors = (
  element: HTMLElement,
  colors?: DoughnutChartColors,
): DoughnutChartResolvedColors => {
  const styles = getComputedStyle(element);

  const tooltipBackground = resolveTokenColor(
    styles,
    colors?.tooltipBackground,
    CHART_TOKEN_VARIABLES.tooltipBackground,
  );

  return {
    series: resolveSeriesColors(styles, colors?.series),
    border: colors?.border ? resolveColor(styles, colors.border) : tooltipBackground,
    legendText: resolveTokenColor(styles, colors?.legendText, CHART_TOKEN_VARIABLES.axisText),
    tooltipBackground,
    tooltipText: resolveTokenColor(styles, colors?.tooltipText, CHART_TOKEN_VARIABLES.tooltipText),
    tooltipBorder: resolveTokenColor(
      styles,
      colors?.tooltipBorder,
      CHART_TOKEN_VARIABLES.tooltipBorder,
    ),
  };
};

export const createDoughnutChartData = ({
  labels,
  data,
  series,
  element,
  colors,
}: {
  readonly labels: string[];
  readonly data: number[];
  readonly series?: DoughnutChartSeries[];
  readonly element?: HTMLElement;
  readonly colors: DoughnutChartResolvedColors;
}): ChartJSData => {
  if (colors.series.length === 0) {
    throw new Error('[DoughnutChart] At least one series color is required.');
  }

  const items: DoughnutChartSeries[] = series ?? [{ label: 'Doughnut', data }];
  const datasets: DoughnutChartDataset[] = items.map((item) => {
    const seriesColor =
      item.color && element ? resolveColor(getComputedStyle(element), item.color) : item.color;

    return {
      label: item.label,
      data: item.data,
      backgroundColor: item.data.map((_, index) => {
        const color = seriesColor || colors.series[index % colors.series.length];
        if (!color) throw new Error('[DoughnutChart] Unable to resolve series color.');
        return color;
      }),
      borderColor: item.data.map(() => colors.border),
      borderWidth: DOUGHNUT_CHART_CONFIG.borderWidth,
      hoverOffset: DOUGHNUT_CHART_CONFIG.hoverOffset,
    };
  });

  return { labels, datasets } as unknown as ChartJSData;
};

export const createDoughnutChartOptions = ({
  options,
  colors,
}: {
  readonly options?: DoughnutChartOptions;
  readonly colors: DoughnutChartResolvedColors;
}): ChartJSOptions => {
  const optionRecord = isObject(options) ? options : undefined;
  const pluginOptions = getRecordConfig(optionRecord, 'plugins');
  const legendConfig = getRecordConfig(pluginOptions, 'legend');
  const legendLabelsConfig = getRecordConfig(legendConfig, 'labels');
  const tooltipConfig = getRecordConfig(pluginOptions, 'tooltip');
  const datalabelsConfig = getRecordConfig(pluginOptions, 'datalabels');
  const nativeCutout = optionRecord?.['cutout'];
  const nativeRadius = optionRecord?.['radius'];

  return {
    ...options,
    height: options?.height ?? DOUGHNUT_CHART_CONFIG.height,
    responsive: options?.responsive ?? true,
    maintainAspectRatio: options?.maintainAspectRatio ?? false,
    cutout:
      options?.innerRadius ??
      (isString(nativeCutout) || typeof nativeCutout === 'number'
        ? nativeCutout
        : DOUGHNUT_CHART_CONFIG.innerRadius),
    radius:
      options?.outerRadius ??
      (isString(nativeRadius) || typeof nativeRadius === 'number'
        ? nativeRadius
        : DOUGHNUT_CHART_CONFIG.outerRadius),
    scales: {
      ...getRecordConfig(optionRecord, 'scales'),
      x: {
        display: false,
        grid: {
          display: false,
          drawBorder: false,
          drawTicks: false,
        },
        border: {
          display: false,
        },
        ticks: {
          display: false,
        },
        ...getRecordConfig(getRecordConfig(optionRecord, 'scales'), 'x'),
      },
      y: {
        display: false,
        grid: {
          display: false,
          drawBorder: false,
          drawTicks: false,
        },
        border: {
          display: false,
        },
        ticks: {
          display: false,
        },
        ...getRecordConfig(getRecordConfig(optionRecord, 'scales'), 'y'),
      },
    },
    plugins: {
      ...pluginOptions,
      legend:
        pluginOptions['legend'] === false
          ? false
          : {
              ...legendConfig,
              display: legendConfig['display'] ?? options?.showLegend ?? true,
              position: legendConfig['position'] ?? DOUGHNUT_CHART_CONFIG.legendPosition,
              labels: {
                color: colors.legendText,
                ...legendLabelsConfig,
                ...(typeof legendLabelsConfig['font'] !== 'function'
                  ? {
                      font: {
                        weight: (options?.boldLegends ?? options?.boldLabels) ? 'bold' : 'normal',
                        ...getRecordConfig(legendLabelsConfig, 'font'),
                      },
                    }
                  : {}),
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
              borderWidth: 1,
              ...tooltipConfig,
            },
      datalabels:
        pluginOptions['datalabels'] === false
          ? false
          : {
              display: false,
              ...datalabelsConfig,
            },
    },
  };
};
