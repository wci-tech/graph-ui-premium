import type { EChartsOption, FunnelSeriesOption, TooltipComponentOption } from 'echarts';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';

import type {
  FunnelChartColors,
  FunnelChartData,
  FunnelChartOptions,
  FunnelChartResolvedColors,
  FunnelChartSeries,
} from '../FunnelChart.types';

import { FUNNEL_CHART_CONFIG } from './BaseFunnelChart.constants';

export interface FunnelChartResolvedSeries extends FunnelChartSeries {
  readonly colors: string[];
  readonly labelColors: string[];
}

export interface FunnelChartDefinition {
  readonly type: 'funnel';
  readonly labels: string[];
  readonly series: FunnelChartResolvedSeries[];
  readonly horizontal: boolean;
  readonly chartBackground?: string;
  readonly showDataLabels: boolean;
  readonly funnelAlign: NonNullable<FunnelChartOptions['funnelAlign']>;
  readonly sort: NonNullable<FunnelChartOptions['sort']>;
  readonly gap: number;
  readonly minSize: NonNullable<FunnelChartOptions['minSize']>;
  readonly maxSize: NonNullable<FunnelChartOptions['maxSize']>;
  readonly showLegend: boolean;
  readonly boldLabels: boolean;
  readonly boldLegends: boolean;
  readonly funnelChartColors: FunnelChartResolvedColors;
}

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asRecord = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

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

  if (resolvedColor) {
    return resolveColor(styles, resolvedColor);
  }

  const fallback = match[2]?.trim();

  if (fallback) {
    return resolveColor(styles, fallback);
  }

  throw new Error(`[FunnelChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

export const resolveFunnelChartColors = (
  element: HTMLElement,
  colors?: FunnelChartColors,
): FunnelChartResolvedColors => {
  const styles = getComputedStyle(element);

  return {
    series:
      colors?.series && colors.series.length > 0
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

const getSeriesColor = (
  item: FunnelChartSeries,
  colorIndex: number,
  colors: FunnelChartResolvedColors,
  styles: CSSStyleDeclaration,
): string => {
  const customColor = item.colors?.[colorIndex] ?? item.color;

  if (customColor) {
    return resolveColor(styles, customColor);
  }

  const color = colors.series[colorIndex % colors.series.length];

  if (!color) {
    throw new Error('[FunnelChart] At least one series color is required.');
  }

  return color;
};

const resolveSeries = (
  element: HTMLElement,
  series: FunnelChartSeries[],
  colors: FunnelChartResolvedColors,
  resolveLabelColor: (fill: string) => string,
): FunnelChartResolvedSeries[] => {
  const styles = getComputedStyle(element);

  return series.map((item) => {
    const stageColors = item.data.map((_, colorIndex) =>
      getSeriesColor(item, colorIndex, colors, styles),
    );

    return {
      ...item,
      data: Array.from(item.data),
      colors: stageColors,
      labelColors: stageColors.map(resolveLabelColor),
    };
  });
};

export const createFunnelChartDefinition = ({
  element,
  data,
  colors,
  options,
  resolveLabelColor,
}: {
  readonly element: HTMLElement;
  readonly data: FunnelChartData;
  readonly colors: FunnelChartResolvedColors;
  readonly options?: FunnelChartOptions;
  readonly resolveLabelColor: (fill: string) => string;
}): FunnelChartDefinition => ({
  type: 'funnel',
  labels: Array.from(data.labels),
  series: resolveSeries(element, data.series, colors, resolveLabelColor),
  horizontal: options?.horizontal ?? false,
  ...(options?.chartBackground !== undefined
    ? { chartBackground: resolveColor(getComputedStyle(element), options.chartBackground) }
    : {}),
  showDataLabels: options?.showDataLabels ?? true,
  funnelAlign: options?.funnelAlign ?? options?.align ?? FUNNEL_CHART_CONFIG.funnelAlign,
  sort: options?.sort ?? FUNNEL_CHART_CONFIG.sort,
  gap: options?.gap ?? FUNNEL_CHART_CONFIG.gap,
  minSize: options?.minSize ?? FUNNEL_CHART_CONFIG.minSize,
  maxSize: options?.maxSize ?? FUNNEL_CHART_CONFIG.maxSize,
  showLegend: options?.showLegend ?? true,
  boldLabels: options?.boldLabels ?? false,
  boldLegends: options?.boldLegends ?? false,
  funnelChartColors: colors,
});

const getSeriesArray = (value: unknown): FunnelSeriesOption[] => {
  if (!Array.isArray(value)) return isRecord(value) ? [value as FunnelSeriesOption] : [];

  return value.filter((item): item is FunnelSeriesOption => isRecord(item));
};

const mergeSeriesItem = (
  generatedItem: FunnelSeriesOption,
  customItem: FunnelSeriesOption,
  legendVisible: boolean,
): FunnelSeriesOption => {
  const data =
    customItem.data ??
    generatedItem.data?.map((item) => {
      if (!isRecord(item)) return item;

      // Generated stage colors are intentional defaults, not overrides of
      // consumer-provided native series colors or label text colors.
      const itemStyle = { ...asRecord(item['itemStyle']) };
      const label = { ...asRecord(item['label']) };
      const customStyle = asRecord(customItem.itemStyle);
      const customLabel = asRecord(customItem.label);

      if (customStyle['color'] !== undefined) delete itemStyle['color'];
      if (customLabel['color'] !== undefined) delete label['color'];

      return {
        ...item,
        itemStyle: { ...itemStyle },
        label: { ...label },
      };
    });

  return {
    ...generatedItem,
    bottom: legendVisible ? FUNNEL_CHART_CONFIG.bottom : FUNNEL_CHART_CONFIG.bottomWithoutLegend,
    ...customItem,
    label: {
      ...generatedItem.label,
      ...customItem.label,
    },
    labelLine: {
      ...generatedItem.labelLine,
      ...customItem.labelLine,
      lineStyle: {
        ...generatedItem.labelLine?.lineStyle,
        ...customItem.labelLine?.lineStyle,
      },
    },
    itemStyle: {
      ...generatedItem.itemStyle,
      ...customItem.itemStyle,
    },
    emphasis: {
      ...generatedItem.emphasis,
      ...customItem.emphasis,
      label: {
        ...generatedItem.emphasis?.label,
        ...customItem.emphasis?.label,
      },
      itemStyle: {
        ...generatedItem.emphasis?.itemStyle,
        ...customItem.emphasis?.itemStyle,
      },
    },
    ...(data !== undefined ? { data } : {}),
  };
};

const mergeSeries = (
  generatedValue: unknown,
  customValue: unknown,
  legendVisible: boolean,
): FunnelSeriesOption[] => {
  const generatedSeries = getSeriesArray(generatedValue);
  const customSeries = getSeriesArray(customValue);

  return generatedSeries.map((generatedItem, index) =>
    mergeSeriesItem(generatedItem, customSeries[index] ?? {}, legendVisible),
  );
};

/**
 * Merges generated defaults with native overrides. Renderer-only options
 * remain available to ECharts while funnel-specific options are consumed here.
 */
export const mergeFunnelChartOptions = (
  generatedOptions: EChartsOption,
  options?: FunnelChartOptions,
): FunnelChartOptions => {
  const {
    funnelAlign: _funnelAlign,
    align: _align,
    horizontal: _horizontal,
    chartBackground: _chartBackground,
    sort: _sort,
    gap: _gap,
    minSize: _minSize,
    maxSize: _maxSize,
    showLegend,
    showDataLabels: _showDataLabels,
    boldLabels: _boldLabels,
    boldLegends: _boldLegends,
    crosshair: _crosshair,
    isBoxVisible: _isBoxVisible,
    tooltip,
    legend,
    series,
    ...rest
  } = options ?? {};

  const generatedTooltip = isRecord(generatedOptions.tooltip)
    ? (generatedOptions.tooltip as TooltipComponentOption)
    : {};
  const generatedLegend = asRecord(generatedOptions.legend);

  const mergeLegend = (value: unknown) => {
    const customLegend = asRecord(value);

    return {
      ...generatedLegend,
      ...customLegend,
      show:
        showLegend ??
        (typeof customLegend['show'] === 'boolean'
          ? customLegend['show']
          : generatedLegend['show'] !== false),
      textStyle: {
        ...asRecord(generatedLegend['textStyle']),
        ...asRecord(customLegend['textStyle']),
      },
    };
  };

  const mergedLegend = Array.isArray(legend) ? legend.map(mergeLegend) : mergeLegend(legend);
  const legendVisible = Array.isArray(mergedLegend)
    ? mergedLegend.some((item) => item.show)
    : mergedLegend.show;

  const mergeTooltip = (value: unknown): TooltipComponentOption => {
    const customTooltip = isRecord(value) ? (value as TooltipComponentOption) : {};

    return {
      ...generatedTooltip,
      ...customTooltip,
      textStyle: {
        ...generatedTooltip.textStyle,
        ...customTooltip.textStyle,
      },
    };
  };

  return {
    ...generatedOptions,
    ...rest,
    height: options?.height ?? `var(--funnel-chart-height, ${FUNNEL_CHART_CONFIG.defaultHeight})`,
    legend: mergedLegend,
    tooltip: Array.isArray(tooltip) ? tooltip.map(mergeTooltip) : mergeTooltip(tooltip),
    series: mergeSeries(generatedOptions.series, series, legendVisible),
  };
};
