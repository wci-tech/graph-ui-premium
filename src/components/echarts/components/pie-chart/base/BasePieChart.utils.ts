import type {
  EChartsOption,
  LegendComponentOption,
  PieSeriesOption,
  TooltipComponentOption,
} from 'echarts';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';

import type {
  PieChartColors,
  PieChartData,
  PieChartOptions,
  PieChartResolvedColors,
} from '../PieChart.types';

import { PIE_CHART_CONFIG } from './BasePieChart.constants';

export interface PieChartDefinition {
  readonly type: 'pie';
  readonly label?: string;
  readonly labels: string[];
  readonly data: number[];
  readonly pieChartColors: PieChartResolvedColors;
  readonly chartBackground?: string;
}

type PieRadius = NonNullable<PieSeriesOption['radius']>;
type PieCenter = NonNullable<PieSeriesOption['center']>;

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asRecord = (value: unknown): Record<string, unknown> => (isRecord(value) ? value : {});

const asTooltip = (value: unknown): TooltipComponentOption =>
  isRecord(value) ? (value as TooltipComponentOption) : {};

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = styles.getPropertyValue(variableName).trim();

  if (!value) {
    throw new Error(`[PieChart] Missing required CSS variable "${variableName}".`);
  }

  return value;
};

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

  throw new Error(`[PieChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): readonly string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

export const resolvePieChartColors = (
  element: HTMLElement,
  colors?: PieChartColors,
): PieChartResolvedColors => {
  const styles = getComputedStyle(element);
  const resolveToken = (name: string): string =>
    resolveColor(styles, resolveCssVariable(styles, name));

  return {
    series:
      colors?.series && colors.series.length > 0
        ? colors.series.map((color) => resolveColor(styles, color))
        : resolveDefaultSeriesColors(styles),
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

export const createPieChartDefinition = ({
  element,
  data,
  colors,
  options,
}: {
  readonly element: HTMLElement;
  readonly data: PieChartData;
  readonly colors: PieChartResolvedColors;
  readonly options?: PieChartOptions;
}): PieChartDefinition => ({
  type: 'pie',
  ...(data.label !== undefined ? { label: data.label } : {}),
  labels: [...data.labels],
  data: [...data.data],
  pieChartColors: colors,
  ...(options?.chartBackground !== undefined
    ? { chartBackground: resolveColor(getComputedStyle(element), options.chartBackground) }
    : {}),
});

const isPieRadius = (value: unknown): value is PieRadius => {
  if (typeof value === 'string' || typeof value === 'number') {
    return true;
  }

  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((item) => typeof item === 'string' || typeof item === 'number')
  );
};

const isPieCenter = (value: unknown): value is PieCenter =>
  Array.isArray(value) &&
  value.length === 2 &&
  value.every((item) => typeof item === 'string' || typeof item === 'number');

export const resolvePieRadius = (value: unknown, fallback: PieRadius): PieRadius =>
  isPieRadius(value) ? value : fallback;

export const resolvePieCenter = (value: unknown, fallback: PieCenter): PieCenter =>
  isPieCenter(value) ? value : fallback;

export const mergePieChartOptions = (
  generatedOptions: EChartsOption,
  options?: PieChartOptions,
  resolveLabelColor?: (fill: string) => string,
): PieChartOptions => {
  const {
    crosshair: _crosshair,
    boldLabels,
    boldLegends,
    isBoxVisible: _isBoxVisible,
    chartBackground: _chartBackground,
    height: _height,
    tooltip,
    legend,
    series,
    ...rest
  } = options ?? {};

  const generatedSeries = Array.isArray(generatedOptions.series)
    ? generatedOptions.series
    : generatedOptions.series
      ? [generatedOptions.series]
      : [];

  const customSeries = Array.isArray(series) ? series : series ? [series] : [];
  const generatedPieSeries = asRecord(generatedSeries[0]);
  const customPieSeries = asRecord(customSeries[0]);
  const generatedItemStyle = asRecord(generatedPieSeries['itemStyle']);
  const customItemStyle = asRecord(customPieSeries['itemStyle']);
  const generatedEmphasis = asRecord(generatedPieSeries['emphasis']);
  const customEmphasis = asRecord(customPieSeries['emphasis']);
  const generatedLabel = asRecord(generatedPieSeries['label']);
  const customLabel = asRecord(customPieSeries['label']);
  const generatedLabelLine = asRecord(generatedPieSeries['labelLine']);
  const customLabelLine = asRecord(customPieSeries['labelLine']);
  const generatedLegend = asRecord(generatedOptions.legend);

  const mergeLegend = (value: unknown): LegendComponentOption => {
    const custom = asRecord(value);

    const positioned = {
      ...generatedLegend,
      ...custom,
      ...(custom['top'] !== undefined && custom['bottom'] === undefined
        ? { bottom: 'auto' }
        : {}),
      ...(custom['right'] !== undefined && custom['left'] === undefined
        ? { left: 'auto' }
        : {}),
    };

    return {
      ...positioned,
      textStyle: {
        ...asRecord(generatedLegend['textStyle']),
        fontWeight: boldLegends ? ('bold' as const) : ('normal' as const),
        ...asRecord(custom['textStyle']),
      },
    } as LegendComponentOption;
  };

  const resolvedLegend = Array.isArray(legend) ? legend.map(mergeLegend) : mergeLegend(legend);
  const legends = Array.isArray(resolvedLegend) ? resolvedLegend : [resolvedLegend];
  const visibleLegends = legends.filter((item) => item.show !== false);
  const topLegend = visibleLegends.some((item) => item.top !== undefined && item.top !== 'auto');
  const bottomLegend = visibleLegends.some((item) => item.top === undefined || item.top === 'auto');

  const label: Record<string, unknown> = {
    ...generatedLabel,
    fontWeight: boldLabels ? ('bold' as const) : ('normal' as const),
    ...customLabel,
  };

  const labelPosition = label['position'];
  const outsideLabel = labelPosition === 'outside' || labelPosition === 'outer';
  const itemStyle: Record<string, unknown> = { ...generatedItemStyle, ...customItemStyle };
  const palette = customPieSeries['color'] ?? options?.color ?? generatedOptions.color;
  const nativeColor = itemStyle['color'];

  const useSliceContrast =
    resolveLabelColor !== undefined &&
    (labelPosition === 'inside' || labelPosition === 'inner') &&
    customLabel['color'] === undefined &&
    asRecord(customEmphasis['label'])['color'] === undefined &&
    (nativeColor === undefined || typeof nativeColor === 'string');

  const data = Array.isArray(generatedPieSeries['data'])
    ? generatedPieSeries['data'].map((point, index) => {
      const item = asRecord(point);
      const { color: generatedColor, ...pointStyle } = asRecord(item['itemStyle']);

      const paletteColor =
        Array.isArray(palette) && palette.length > 0
          ? palette[customPieSeries['colorBy'] === 'series' ? 0 : index % palette.length]
          : generatedColor;

      const fill = nativeColor ?? paletteColor;

      return {
        ...item,
        // An explicit series-level color (including a callback or gradient) is native.
        itemStyle: {
          ...pointStyle,
          ...(nativeColor === undefined && paletteColor !== undefined
            ? { color: paletteColor }
            : {}),
        },
        ...(useSliceContrast && typeof fill === 'string'
          ? {
            label: {
              ...asRecord(item['label']),
              color: resolveLabelColor(fill),
            },
          }
          : {}),
      };
    })
    : [];

  const generatedTooltip = asTooltip(generatedOptions.tooltip);

  const mergeTooltip = (value: unknown) => {
    const custom = asTooltip(value);

    return {
      ...generatedTooltip,
      ...custom,
      textStyle: {
        ...generatedTooltip.textStyle,
        ...custom.textStyle,
      },
    };
  };

  const pieSeries = {
    ...generatedPieSeries,
    top: PIE_CHART_CONFIG.layoutPadding + (topLegend ? PIE_CHART_CONFIG.legendSpace : 0),
    bottom: PIE_CHART_CONFIG.layoutPadding + (bottomLegend ? PIE_CHART_CONFIG.legendSpace : 0),
    ...(options?.animationDuration !== undefined
      ? { animationDuration: options.animationDuration }
      : {}),
    ...(options?.animationDurationUpdate !== undefined
      ? { animationDurationUpdate: options.animationDurationUpdate }
      : {}),
    ...(options?.animationEasing !== undefined
      ? { animationEasing: options.animationEasing }
      : {}),
    ...(options?.animationEasingUpdate !== undefined
      ? { animationEasingUpdate: options.animationEasingUpdate }
      : {}),
    ...customPieSeries,
    // The shared Pie API owns the type and slice data.
    type: 'pie',
    ...(options?.animation === false ? { animation: false } : {}),
    itemStyle,
    emphasis: {
      ...generatedEmphasis,
      ...customEmphasis,
      itemStyle: {
        ...asRecord(generatedEmphasis['itemStyle']),
        ...asRecord(customEmphasis['itemStyle']),
      },
      label: {
        ...asRecord(generatedEmphasis['label']),
        ...asRecord(customEmphasis['label']),
      },
    },
    label,
    labelLine: {
      ...generatedLabelLine,
      show: outsideLabel,
      ...customLabelLine,
    },
    data,
  } as PieSeriesOption;

  return {
    ...generatedOptions,
    ...rest,
    height: options?.height ?? `var(--pie-chart-height, ${PIE_CHART_CONFIG.defaultHeight})`,
    tooltip: Array.isArray(tooltip) ? tooltip.map(mergeTooltip) : mergeTooltip(tooltip),
    legend: resolvedLegend,
    series: [pieSeries],
  };
};