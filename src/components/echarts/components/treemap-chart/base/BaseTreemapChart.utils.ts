import type { EChartsOption } from 'echarts';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';

import type {
  TreemapChartColors,
  TreemapChartData,
  TreemapChartDataItem,
  TreemapChartOptions,
  TreemapChartResolvedColors,
  TreemapChartSeries,
} from '../TreemapChart.types';

import { TREEMAP_CHART_CONFIG } from './BaseTreemapChart.constants';

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asRecord = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = styles.getPropertyValue(variableName).trim();
  if (!value) throw new Error(`[TreemapChart] Missing required CSS variable "${variableName}".`);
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
  throw new Error(`[TreemapChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

export const resolveTreemapChartColors = (
  element: HTMLElement,
  colors?: TreemapChartColors,
): TreemapChartResolvedColors => {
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

export interface TreemapChartResolvedSeries extends TreemapChartSeries {
  readonly color: string;
  readonly data: TreemapChartResolvedItem[];
  readonly labelColor: string;
}

interface TreemapChartResolvedItem extends TreemapChartDataItem {
  readonly label?: { readonly color: string };
  readonly children?: TreemapChartResolvedItem[];
}

export interface TreemapChartDefinition {
  readonly type: 'treemap';
  readonly labels: string[];
  readonly series: TreemapChartResolvedSeries[];
  readonly treemapChartColors: TreemapChartResolvedColors;
  readonly showLabels: boolean;
  readonly boldLabels: boolean;
  readonly spacing: number;
  readonly borderWidth: number;
  readonly minimumLabelValue: number;
  readonly showTooltipValue: boolean;
  readonly valueFormatter?: (value: number) => string;
  readonly chartBackground?: string;
  readonly upperLabelColor: string;
  readonly showUpperLabels: boolean;
  readonly showBreadcrumb: boolean;
  readonly leafDepth: number | null;
  readonly visibleMin: number;
  readonly roam: boolean | 'scale' | 'move';
  readonly nodeClick: false | 'zoomToNode' | 'link';
  readonly drillDownIcon: string;
  readonly valueSuffix: string;
}

const getSeriesColor = (
  item: TreemapChartSeries,
  index: number,
  colors: TreemapChartResolvedColors,
  styles: CSSStyleDeclaration,
): string => {
  if (item.color) return resolveColor(styles, item.color);
  const color = colors.series[index % colors.series.length];
  if (!color) throw new Error('[TreemapChart] At least one series color is required.');
  return color;
};

const resolveDataItems = (
  items: TreemapChartDataItem[],
  colors: TreemapChartResolvedColors,
  styles: CSSStyleDeclaration,
  resolveLabelColor: (fill: string) => string,
  inheritedColor?: string,
  hasNativeLabelColor = false,
): TreemapChartResolvedItem[] =>
  items
    .filter((item) => Number.isFinite(item.value) && item.value >= 0)
    .map((item, index) => {
      const paletteColor = colors.series[index % colors.series.length];
      const color = item.color
        ? resolveColor(styles, item.color)
        : item.itemStyle?.color
          ? resolveColor(styles, item.itemStyle.color)
          : (inheritedColor ?? paletteColor);

      return {
        ...item,
        ...(color
          ? {
              color,
              itemStyle: {
                ...item.itemStyle,
                color,
                ...(item.itemStyle?.borderColor !== undefined
                  ? { borderColor: resolveColor(styles, item.itemStyle.borderColor) }
                  : {}),
              },
              ...(!hasNativeLabelColor ? { label: { color: resolveLabelColor(color) } } : {}),
            }
          : {}),
        ...(item.children?.length
          ? {
              children: resolveDataItems(
                item.children,
                colors,
                styles,
                resolveLabelColor,
                color,
                hasNativeLabelColor,
              ),
            }
          : {}),
      };
    });

const resolveSeries = (
  element: HTMLElement,
  data: TreemapChartData,
  colors: TreemapChartResolvedColors,
  resolveLabelColor: (fill: string) => string,
  options?: TreemapChartOptions,
): TreemapChartResolvedSeries[] => {
  const styles = getComputedStyle(element);

  return data.series.map((item, index) => {
    const color = getSeriesColor(item, index, colors, styles);
    const nativeSeries = Array.isArray(options?.series) ? options.series[index] : options?.series;
    const hasNativeLabelColor = asRecord(asRecord(nativeSeries)['label'])['color'] !== undefined;

    return {
      ...item,
      color,
      labelColor: resolveLabelColor(color),
      data: resolveDataItems(
        item.data,
        colors,
        styles,
        resolveLabelColor,
        item.color !== undefined || data.series.length > 1 ? color : undefined,
        hasNativeLabelColor,
      ),
    };
  });
};

export const createTreemapChartDefinition = ({
  element,
  data,
  colors,
  options,
  resolveLabelColor,
}: {
  readonly element: HTMLElement;
  readonly data: TreemapChartData;
  readonly colors: TreemapChartResolvedColors;
  readonly options?: TreemapChartOptions;
  readonly resolveLabelColor: (fill: string) => string;
}): TreemapChartDefinition => ({
  type: 'treemap',
  labels: [],
  series: resolveSeries(element, data, colors, resolveLabelColor, options),
  treemapChartColors: colors,
  showLabels: options?.showDataLabels ?? options?.showLabels ?? true,
  boldLabels: options?.boldLabels ?? false,
  spacing: options?.spacing ?? TREEMAP_CHART_CONFIG.gapWidth,
  borderWidth: options?.borderWidth ?? TREEMAP_CHART_CONFIG.borderWidth,
  minimumLabelValue: options?.minimumLabelValue ?? TREEMAP_CHART_CONFIG.minimumLabelValue,
  showTooltipValue: options?.showTooltipValue ?? true,
  ...(options?.valueFormatter !== undefined ? { valueFormatter: options.valueFormatter } : {}),
  ...(options?.chartBackground !== undefined
    ? { chartBackground: resolveColor(getComputedStyle(element), options.chartBackground) }
    : {}),
  upperLabelColor: resolveLabelColor(colors.axisLine),
  showUpperLabels:
    options?.showUpperLabels ?? options?.showDataLabels ?? options?.showLabels ?? true,
  showBreadcrumb:
    options?.showBreadcrumb ??
    data.series.some((series) => series.data.some((item) => item.children?.length)),
  leafDepth: options?.leafDepth === undefined ? TREEMAP_CHART_CONFIG.leafDepth : options.leafDepth,
  visibleMin: options?.visibleMin ?? TREEMAP_CHART_CONFIG.visibleMin,
  roam: options?.roam ?? 'move',
  nodeClick: options?.nodeClick ?? 'zoomToNode',
  drillDownIcon: options?.drillDownIcon ?? TREEMAP_CHART_CONFIG.drillDownIcon,
  valueSuffix: options?.valueSuffix ?? TREEMAP_CHART_CONFIG.valueSuffix,
});

const mergeTreemapSeries = (
  generatedSeries: EChartsOption['series'],
  customSeries: EChartsOption['series'],
): EChartsOption['series'] => {
  if (!generatedSeries) return undefined;

  const generated = Array.isArray(generatedSeries) ? generatedSeries : [generatedSeries];
  const custom = customSeries ? (Array.isArray(customSeries) ? customSeries : [customSeries]) : [];

  if (!custom.length) return generatedSeries;

  return generated.map((series, index) => {
    const override = custom[index];
    if (!isRecord(series) || !isRecord(override)) return series;

    const generatedLevels = Array.isArray(series['levels']) ? series['levels'] : [];
    const customLevels = Array.isArray(override['levels']) ? override['levels'] : [];

    return {
      ...series,
      ...override,
      itemStyle: {
        ...asRecord(series['itemStyle']),
        ...asRecord(override['itemStyle']),
      },
      label: {
        ...asRecord(series['label']),
        ...asRecord(override['label']),
      },
      upperLabel: {
        ...asRecord(series['upperLabel']),
        ...asRecord(override['upperLabel']),
      },
      breadcrumb: {
        ...asRecord(series['breadcrumb']),
        ...asRecord(override['breadcrumb']),
        itemStyle: {
          ...asRecord(asRecord(series['breadcrumb'])['itemStyle']),
          ...asRecord(asRecord(override['breadcrumb'])['itemStyle']),
        },
      },
      ...(customLevels.length
        ? {
            levels: Array.from(
              { length: Math.max(generatedLevels.length, customLevels.length) },
              (_, levelIndex) => ({
                ...asRecord(generatedLevels[levelIndex]),
                ...asRecord(customLevels[levelIndex]),
                itemStyle: {
                  ...asRecord(asRecord(generatedLevels[levelIndex])['itemStyle']),
                  ...asRecord(asRecord(customLevels[levelIndex])['itemStyle']),
                },
                upperLabel: {
                  ...asRecord(asRecord(generatedLevels[levelIndex])['upperLabel']),
                  ...asRecord(asRecord(customLevels[levelIndex])['upperLabel']),
                },
              }),
            ),
          }
        : {}),
    };
  }) as EChartsOption['series'];
};

export const mergeTreemapChartOptions = (
  generatedOptions: EChartsOption,
  options?: TreemapChartOptions,
  element?: HTMLElement,
): TreemapChartOptions => {
  const {
    showLabels: _showLabels,
    showDataLabels: _showDataLabels,
    spacing: _spacing,
    borderWidth: _borderWidth,
    minimumLabelValue: _minimumLabelValue,
    showTooltipValue: _showTooltipValue,
    valueFormatter: _valueFormatter,
    boldLabels: _boldLabels,
    showUpperLabels: _showUpperLabels,
    showBreadcrumb: _showBreadcrumb,
    leafDepth: _leafDepth,
    visibleMin: _visibleMin,
    roam: _roam,
    nodeClick: _nodeClick,
    drillDownIcon: _drillDownIcon,
    valueSuffix: _valueSuffix,
    isBoxVisible: _isBoxVisible,
    chartBackground: _chartBackground,
    tooltip,
    series,
    ...rest
  } = options ?? {};

  const mergedSeries = mergeTreemapSeries(generatedOptions.series, series);
  const generatedTooltip = asRecord(generatedOptions.tooltip);
  const styles = element ? getComputedStyle(element) : undefined;

  const mergeTooltip = (value: unknown) => {
    const custom = asRecord(value);
    const { formatter, ...defaults } = generatedTooltip;
    const textStyle = {
      ...asRecord(generatedTooltip['textStyle']),
      ...asRecord(custom['textStyle']),
    };
    const result = {
      ...defaults,
      // Let the native valueFormatter run when the consumer supplies one.
      ...(custom['valueFormatter'] === undefined ? { formatter } : {}),
      ...custom,
      textStyle: {
        ...textStyle,
        ...(styles && typeof textStyle['color'] === 'string'
          ? { color: resolveColor(styles, textStyle['color']) }
          : {}),
      },
    };
    return {
      ...result,
      ...(styles
        ? Object.fromEntries(
            ['backgroundColor', 'borderColor'].flatMap((key) => {
              const color = custom[key];
              return typeof color === 'string' ? [[key, resolveColor(styles, color)]] : [];
            }),
          )
        : {}),
    };
  };

  return {
    ...generatedOptions,
    ...rest,
    height: options?.height ?? `var(--treemap-chart-height, ${TREEMAP_CHART_CONFIG.defaultHeight})`,
    tooltip: Array.isArray(tooltip) ? tooltip.map(mergeTooltip) : mergeTooltip(tooltip),
    ...(mergedSeries !== undefined ? { series: mergedSeries } : {}),
  } as TreemapChartOptions;
};
