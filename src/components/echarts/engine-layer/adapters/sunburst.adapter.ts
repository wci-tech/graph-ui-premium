import { compactObject } from '@wci-tech/core-ui-premium';

import type {
  SunburstChartColors,
  SunburstChartDataItem,
  SunburstChartEffect,
  SunburstChartOptions,
  SunburstChartProps,
  SunburstChartSeriesDefinition,
} from '@/components/echarts/components/sunburst-chart/SunburstChart.types';
import type { ChartEffect, EngineRendererProps } from '@/engines/engine.types';

const ECHARTS_SUNBURST_EFFECTS = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
] as const satisfies readonly SunburstChartEffect[];

/**
 * Checks whether the shared effect is supported by Sunburst Chart.
 *
 * @param effect - Shared chart effect.
 * @returns Whether the effect is supported.
 */
const isSunburstChartEffect = (effect: ChartEffect | undefined): effect is SunburstChartEffect =>
  effect !== undefined && (ECHARTS_SUNBURST_EFFECTS as readonly ChartEffect[]).includes(effect);

/**
 * Resolves the supported effect, falling back to the standard Sunburst animation.
 *
 * @param effect - Shared chart effect.
 * @returns Supported Sunburst effect.
 */
const resolveEffect = (effect: EngineRendererProps['effect']): SunburstChartEffect =>
  isSunburstChartEffect(effect) ? effect : 'none';

/** Checks whether a normalized value is an object rather than a scalar or array. */
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Validates hierarchical nodes recursively, allowing parents without an explicit value.
 *
 * @param value - Normalized chart value.
 * @returns Whether it contains a valid Sunburst node.
 */
const isSunburstDataItem = (value: unknown): value is SunburstChartDataItem => {
  if (!isRecord(value)) return false;

  const name = value['name'];
  const itemValue = value['value'];
  const children = value['children'];

  return (
    typeof name === 'string' &&
    (itemValue === undefined || (typeof itemValue === 'number' && Number.isFinite(itemValue))) &&
    (children === undefined || (Array.isArray(children) && children.every(isSunburstDataItem)))
  );
};

/** Preserves valid hierarchical data and per-node styling without flattening the tree. */
const toSunburstData = (data: readonly unknown[]): SunburstChartDataItem[] =>
  data.filter(isSunburstDataItem);

/**
 * Converts shared series to native Sunburst series, retaining explicit series colors.
 *
 * @param series - Normalized engine series.
 * @returns Native hierarchical series.
 */
const toSunburstSeries = (
  series: EngineRendererProps['data']['series'],
): SunburstChartSeriesDefinition[] =>
  series.map((seriesItem) =>
    compactObject({
      label: seriesItem.label,
      data: toSunburstData(seriesItem.data),
      color: seriesItem.color,
    }),
  );

/**
 * Maps shared chart colors to radial node, label, border and tooltip colors.
 * Sunburst has no Cartesian axes or grid.
 *
 * @param colors - Shared chart colors.
 * @returns Sunburst color configuration or undefined.
 */
const resolveColors = (colors: EngineRendererProps['colors']): SunburstChartColors | undefined => {
  if (!colors) return undefined;

  return compactObject({
    series: colors.series ? Array.from(colors.series) : undefined,
    label: colors.axisText,
    border: colors.axisLine,
    tooltipBackground: colors.tooltipBackground,
    tooltipText: colors.tooltipText,
    tooltipBorder: colors.tooltipBorder,
  });
};

/**
 * Adapts the shared Chart API to the Chart 2 (ECharts) Sunburst renderer.
 *
 * Preserves the hierarchy, supported colors, options, animation effect,
 * download configuration, custom styles and renderer identifiers.
 *
 * @param props - Normalized engine renderer props.
 * @returns Native Sunburst Chart props.
 */
export const adaptEChartsSunburstProps = (props: EngineRendererProps): SunburstChartProps => {
  const {
    data,
    colors,
    options,
    effect,
    showDownload,
    downloadPlacement,
    customStyles,
    className,
    testId,
  } = props;

  return compactObject({
    data: { series: toSunburstSeries(data.series) },
    colors: resolveColors(colors),
    options: options as SunburstChartOptions | undefined,
    effect: resolveEffect(effect),
    showDownload,
    downloadPlacement,
    rendererCustomStyles: customStyles,
    className,
    testId,
  });
};
