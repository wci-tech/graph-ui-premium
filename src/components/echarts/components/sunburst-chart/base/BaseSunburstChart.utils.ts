import { isObject, isString, safeTrim } from '@wci-tech/core-ui-premium';
import type { EChartsOption, SunburstSeriesOption, TooltipComponentOption } from 'echarts';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { createHeatmapLabelColorResolver } from '@/common/utils/heatmapLabelColor.utils';
import type {
  EChartsDefinition,
  EChartsSeriesDefinition,
} from '@/components/echarts/ECharts.types';

import type {
  SunburstChartColors,
  SunburstChartData,
  SunburstChartDataItem,
  SunburstChartOptions,
  SunburstChartResolvedColors,
  SunburstChartSeriesDefinition,
} from '../SunburstChart.types';

import { SUNBURST_CHART_CONFIG } from './BaseSunburstChart.constants';

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const LEGACY_SERIES_VARIABLES = [
  '--sunburst-chart-primary-color',
  '--sunburst-chart-secondary-color',
  '--sunburst-chart-tertiary-color',
  '--sunburst-chart-quaternary-color',
  '--sunburst-chart-quinary-color',
];

const FALLBACK_SERIES_COLORS = ['#f5456e', '#3d9eff', '#59cc26', '#ffae00', '#ff784d'];

const asRecord = (value: unknown): Record<string, unknown> => (isObject(value) ? value : {});

const mergeRecord = (baseValue: unknown, overrideValue: unknown): Record<string, unknown> => ({
  ...asRecord(baseValue),
  ...asRecord(overrideValue),
});

const getCssVariable = (styles: CSSStyleDeclaration, variableName: string): string =>
  safeTrim(styles.getPropertyValue(variableName));

/** Resolves direct colors and CSS variable references before passing them to canvas. */
const resolveColor = (styles: CSSStyleDeclaration, color: string): string => {
  const normalizedColor = safeTrim(color);
  const match = normalizedColor.match(CSS_VARIABLE_PATTERN);

  if (!match || !match[1]) return normalizedColor;

  const value = getCssVariable(styles, match[1]);

  if (value) return resolveColor(styles, value);

  const fallback = safeTrim(match[2]);

  if (fallback) return resolveColor(styles, fallback);

  throw new Error(`[SunburstChart] Unable to resolve CSS color variable "${match[1]}".`);
};

/**
 * Resolves supported color sources in priority order:
 * explicit props, legacy Sunburst variables, shared chart tokens and fallbacks.
 *
 * Legacy variables remain supported for existing consumers.
 */
export const getResolvedSunburstChartColors = (
  element: HTMLElement,
  colors?: SunburstChartColors,
): SunburstChartResolvedColors => {
  const styles = getComputedStyle(element);

  const resolveToken = (
    override: string | undefined,
    legacy: string,
    shared: string,
    fallback: string,
  ): string =>
    resolveColor(
      styles,
      override || getCssVariable(styles, legacy) || getCssVariable(styles, shared) || fallback,
    );

  const defaultPalette = CHART_COLOR_VARIABLES.map((token, index) =>
    resolveColor(
      styles,
      (LEGACY_SERIES_VARIABLES[index]
        ? getCssVariable(styles, LEGACY_SERIES_VARIABLES[index])
        : '') ||
        getCssVariable(styles, token) ||
        FALLBACK_SERIES_COLORS[index % FALLBACK_SERIES_COLORS.length] ||
        '#f5456e',
    ),
  );

  return {
    series: colors?.series?.length
      ? colors.series.map((color) => resolveColor(styles, color))
      : defaultPalette.length
        ? defaultPalette
        : [...FALLBACK_SERIES_COLORS],
    label: resolveToken(
      colors?.label,
      '--sunburst-chart-label-color',
      CHART_TOKEN_VARIABLES.axisText,
      '#ffffff',
    ),
    border: resolveToken(
      colors?.border,
      '--sunburst-chart-border-color',
      CHART_TOKEN_VARIABLES.axisLine,
      '#ffffff',
    ),
    tooltipBackground: resolveToken(
      colors?.tooltipBackground,
      '--sunburst-chart-tooltip-bg-color',
      CHART_TOKEN_VARIABLES.tooltipBackground,
      '#111827',
    ),
    tooltipText: resolveToken(
      colors?.tooltipText,
      '--sunburst-chart-tooltip-text-color',
      CHART_TOKEN_VARIABLES.tooltipText,
      '#ffffff',
    ),
    tooltipBorder: resolveToken(
      colors?.tooltipBorder,
      '--sunburst-chart-tooltip-accent-color',
      CHART_TOKEN_VARIABLES.tooltipBorder,
      '#f5456e',
    ),
  };
};

/** Preserves the original data.series, data.datasets and direct series inputs. */
const getSunburstChartSeries = (
  data: SunburstChartData | undefined,
  series: SunburstChartSeriesDefinition[] | undefined,
): SunburstChartSeriesDefinition[] => data?.series ?? data?.datasets ?? series ?? [];

/**
 * Assigns palette colors to independent root branches, while child nodes inherit
 * the branch color unless they provide an explicit color or item style.
 *
 * No input node or nested array is mutated.
 */
const applySunburstItemColors = (
  items: SunburstChartDataItem[],
  palette: string[],
  styles: CSSStyleDeclaration,
  inheritedColor?: string,
): SunburstChartDataItem[] =>
  items.map((item, index) => {
    const color =
      item.color ??
      item.itemStyle?.color ??
      inheritedColor ??
      palette[index % palette.length] ??
      '#f5456e';

    const resolvedColor = resolveColor(styles, color);

    return {
      ...item,
      color: resolvedColor,
      itemStyle: {
        ...item.itemStyle,
        color: resolvedColor,
        ...(item.itemStyle?.borderColor !== undefined
          ? {
              borderColor: resolveColor(styles, item.itemStyle.borderColor),
            }
          : {}),
      },
      ...(item.children
        ? {
            children: applySunburstItemColors(item.children, palette, styles, resolvedColor),
          }
        : {}),
    };
  });

/**
 * Converts the resolved hierarchy into the shared ECharts definition while
 * retaining the existing Sunburst definition color fields.
 */
export const createSunburstChartDefinition = ({
  data,
  series,
  colors,
  options,
  element,
}: {
  readonly data?: SunburstChartData;
  readonly series?: SunburstChartSeriesDefinition[];
  readonly colors: SunburstChartResolvedColors;
  readonly options?: SunburstChartOptions;
  readonly element: HTMLElement;
}): EChartsDefinition => {
  const styles = getComputedStyle(element);
  const palette = colors.series;
  const firstColor = palette[0] ?? '#f5456e';

  return {
    type: 'sunburst',
    labels: [],
    showLabels: options?.showLabels ?? true,
    boldLabels: options?.boldLabels ?? false,
    labelRotate: options?.labelRotate ?? 'radial',
    labelPosition: options?.labelPosition ?? 'inside',
    radius: options?.radius ?? SUNBURST_CHART_CONFIG.defaultRadius,
    sort: options?.sort ?? null,
    nodeClick: options?.nodeClick ?? 'rootToNode',
    emphasisFocus: options?.emphasisFocus ?? 'ancestor',
    valueSuffix: options?.valueSuffix ?? SUNBURST_CHART_CONFIG.valueSuffix,
    ...(options?.chartBackground !== undefined
      ? {
          chartBackground: resolveColor(styles, options.chartBackground),
        }
      : {}),
    sunburstChartColors: {
      primaryColor: firstColor,
      secondaryColor: palette[1] ?? firstColor,
      tertiaryColor: palette[2] ?? firstColor,
      quaternaryColor: palette[3] ?? firstColor,
      quinaryColor: palette[4] ?? firstColor,
      labelColor: colors.label,
      borderColor: colors.border,
      tooltipBgColor: colors.tooltipBackground,
      tooltipTextColor: colors.tooltipText,
      tooltipAccentColor: colors.tooltipBorder,
    },
    series: getSunburstChartSeries(data, series).map((item, index): EChartsSeriesDefinition => {
      const explicitColor = item.color !== undefined ? resolveColor(styles, item.color) : undefined;

      const seriesColor = explicitColor ?? palette[index % palette.length] ?? firstColor;

      return {
        label: item.label ?? item.name ?? 'Global Distribution',
        name: item.name ?? item.label ?? 'Global Distribution',
        type: 'sunburst',
        color: seriesColor,
        data: applySunburstItemColors(item.data, palette, styles, explicitColor),
      } as unknown as EChartsSeriesDefinition;
    }),
  };
};

/** Merges tooltip text styles instead of removing the resolved theme colors. */
const mergeTooltip = (base: unknown, override: unknown): TooltipComponentOption =>
  ({
    ...mergeRecord(base, override),
    textStyle: mergeRecord(asRecord(base)['textStyle'], asRecord(override)['textStyle']),
  }) as TooltipComponentOption;

const mergeLevels = (base: unknown, override: unknown[]): unknown[] => {
  const defaults = Array.isArray(base) ? base : [];

  return override.map((level, index) => ({
    ...mergeRecord(defaults[index], level),
    itemStyle: mergeRecord(asRecord(defaults[index])['itemStyle'], asRecord(level)['itemStyle']),
    label: mergeRecord(asRecord(defaults[index])['label'], asRecord(level)['label']),
  }));
};

/**
 * Applies native series style overrides without replacing the normalized tree.
 *
 * Accepts both single-object and array-shaped ECharts series overrides.
 */
const mergeSunburstSeries = (
  generated: EChartsOption['series'],
  custom: NonNullable<EChartsOption['series']>,
): NonNullable<EChartsOption['series']> => {
  const defaults = Array.isArray(generated) ? generated : generated ? [generated] : [];

  const overrides = Array.isArray(custom) ? custom : [custom];

  if (!defaults.length) return custom;

  return defaults.map((seriesItem, index) => {
    const overrideItem = overrides[index];

    if (!isObject(seriesItem) || !isObject(overrideItem)) {
      return seriesItem;
    }

    const merged: Record<string, unknown> = {
      ...seriesItem,
      ...overrideItem,
      type: 'sunburst',
      data: seriesItem['data'],
    };

    for (const key of ['itemStyle', 'label', 'emphasis', 'blur', 'select']) {
      if (isObject(overrideItem[key])) {
        merged[key] = mergeRecord(seriesItem[key], overrideItem[key]);
      }
    }

    if (Array.isArray(overrideItem['levels'])) {
      merged['levels'] = mergeLevels(seriesItem['levels'], overrideItem['levels']);
    }

    return merged as unknown as SunburstSeriesOption;
  });
};

/**
 * Resolves an accessible label color for every Sunburst segment, using
 * the same contrast and opacity handling as Heatmap.
 *
 * Recursively processes parent and child nodes using their resolved
 * segment background colors.
 *
 * Outside labels and explicit native label colors retain their configured
 * styles. ECharts level zero represents the virtual root, so the actual
 * data hierarchy starts at level one.
 *
 * No input node or nested array is mutated.
 *
 * @param series - Resolved native ECharts series.
 * @param customSeries - Consumer-provided native series overrides.
 * @param resolveLabelColor - Accessible text color resolver.
 * @returns Series with contrast-aware Sunburst labels.
 */
const applySunburstLabelColors = (
  series: NonNullable<EChartsOption['series']>,
  customSeries: EChartsOption['series'],
  resolveLabelColor: (fill: string, opacity?: number) => string,
): NonNullable<EChartsOption['series']> => {
  const items = Array.isArray(series) ? series : [series];
  const overrides = Array.isArray(customSeries) ? customSeries : [customSeries];

  return items.map((item, index) => {
    if (item.type !== 'sunburst' || !item.data) return item;

    const customLabel = asRecord(asRecord(overrides[index])['label']);

    const resolveNodes = (
      nodes: NonNullable<SunburstSeriesOption['data']>,
      depth: number,
    ): NonNullable<SunburstSeriesOption['data']> =>
      nodes.map((node) => {
        const level = item.levels?.[depth];

        const position =
          node.label?.position ?? level?.label?.position ?? item.label?.position ?? 'inside';

        const fill = node.itemStyle?.color ?? level?.itemStyle?.color ?? item.itemStyle?.color;

        const opacity =
          node.itemStyle?.opacity ?? level?.itemStyle?.opacity ?? item.itemStyle?.opacity ?? 1;

        const hasCustomColor =
          node.label?.color !== undefined ||
          level?.label?.color !== undefined ||
          customLabel['color'] !== undefined;

        return {
          ...node,
          ...(position === 'inside' && !hasCustomColor && isString(fill)
            ? {
                label: {
                  ...node.label,
                  color: resolveLabelColor(fill, opacity),
                },
              }
            : {}),
          ...(node.children
            ? {
                children: resolveNodes(node.children, depth + 1),
              }
            : {}),
        };
      });

    return {
      ...item,
      data: resolveNodes(item.data, 1),
    };
  });
};

/**
 * Merges native ECharts options and renderer fields after consuming the
 * Sunburst-specific high-level options.
 *
 * Resolves accessible node labels after merging native series overrides
 * and the final chart background.
 *
 * @param adaptedOptions - Generated native ECharts options.
 * @param options - Consumer-provided Sunburst options.
 * @param element - Mounted chart wrapper element.
 * @param getAccessibleTextColor - Shared accessible text color resolver.
 * @returns Final Sunburst Chart options.
 */
export const mergeSunburstChartOptions = (
  adaptedOptions: EChartsOption,
  options: SunburstChartOptions | undefined,
  element: HTMLElement,
  getAccessibleTextColor: (backgroundColor: string) => string,
): SunburstChartOptions => {
  const {
    showLabels: _showLabels,
    boldLabels: _boldLabels,
    labelRotate: _labelRotate,
    labelPosition: _labelPosition,
    radius: _radius,
    sort: _sort,
    nodeClick: _nodeClick,
    emphasisFocus: _emphasisFocus,
    valueSuffix: _valueSuffix,
    chartBackground: _chartBackground,
    tooltip,
    series,
    ...rest
  } = options ?? {};

  const backgroundColor = rest.backgroundColor ?? adaptedOptions.backgroundColor;

  const nativeBackground = isString(backgroundColor)
    ? resolveColor(getComputedStyle(element), backgroundColor)
    : undefined;

  const resolveLabelColor = createHeatmapLabelColorResolver(
    element,
    getAccessibleTextColor,
    nativeBackground,
  );

  const mergedSeries =
    series !== undefined
      ? mergeSunburstSeries(adaptedOptions.series, series)
      : adaptedOptions.series;

  return {
    ...adaptedOptions,
    height: `var(--sunburst-chart-height, ${SUNBURST_CHART_CONFIG.defaultHeight})`,
    ...rest,
    ...(tooltip !== undefined
      ? {
          tooltip: Array.isArray(tooltip)
            ? tooltip.map((item) => mergeTooltip(adaptedOptions.tooltip, item))
            : mergeTooltip(adaptedOptions.tooltip, tooltip),
        }
      : {}),
    ...(mergedSeries !== undefined
      ? {
          series: applySunburstLabelColors(mergedSeries, series, resolveLabelColor),
        }
      : {}),
  };
};
