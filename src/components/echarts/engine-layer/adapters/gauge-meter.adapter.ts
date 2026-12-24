import { compactObject } from '@wci-tech/core-ui-premium';

import { toNumberSeriesData } from '@/common/utils/adaptersHelper.utils';
import type {
  GaugeMeterColors,
  GaugeMeterEffect,
  GaugeMeterOptions,
  GaugeMeterProps,
} from '@/components/echarts/components/gauge-meter/GaugeMeter.types';
import type { ChartColors, EngineRendererProps } from '@/engines/engine.types';

const ECHARTS_GAUGE_METER_EFFECTS: readonly GaugeMeterEffect[] = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
];

/**
 * Resolves a shared chart effect into a supported Gauge Meter effect.
 *
 * @param effect - Shared animation effect.
 * @returns Supported effect, or the default "none" effect.
 */
const resolveEffect = (effect: EngineRendererProps['effect']): GaugeMeterEffect =>
  ECHARTS_GAUGE_METER_EFFECTS.includes(effect as GaugeMeterEffect)
    ? (effect as GaugeMeterEffect)
    : 'none';

/**
 * Resolves the first numeric series into proportional gauge segment widths.
 *
 * @param data - Normalized chart data.
 * @returns Gauge segment values.
 */
const resolveData = (data: EngineRendererProps['data']): number[] => {
  const [seriesItem] = data.series;

  return seriesItem ? toNumberSeriesData(seriesItem.data) : [];
};

/**
 * Maps shared colors to the native gauge palette, pointer and text colors.
 *
 * @param colors - Shared chart color configuration.
 * @returns Gauge Meter colors or undefined.
 */
const resolveColors = (colors: ChartColors | undefined): GaugeMeterColors | undefined => {
  if (!colors) return undefined;

  return compactObject({
    series: colors.series ? Array.from(colors.series) : undefined,
    needle: colors.axisLine,
    label: colors.axisText,
    score: colors.axisText,
    scoreLabel: colors.axisText,
    axisLine: colors.grid,
    tooltipBackground: colors.tooltipBackground,
    tooltipText: colors.tooltipText,
    tooltipBorder: colors.tooltipBorder,
  });
};

/**
 * Resolves shared options into the native Gauge Meter option contract.
 *
 * @param options - Shared chart options.
 * @returns Gauge Meter options or undefined.
 */
const resolveOptions = (options: EngineRendererProps['options']): GaugeMeterOptions | undefined =>
  options as GaugeMeterOptions | undefined;

/**
 * Extracts an explicitly configured finite gauge reading.
 *
 * @param options - Native Gauge Meter options.
 * @returns Gauge reading or undefined when no finite value is supplied.
 */
const resolveValue = (options: GaugeMeterOptions | undefined): number | undefined => {
  const value = options?.value;

  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
};

/**
 * Adapts the shared Chart API to the ECharts Gauge Meter.
 *
 * Preserves normalized data, supported effects, renderer options, styles
 * and download placement. Segment widths and the current reading are separate.
 *
 * @param props - Normalized engine renderer props.
 * @returns Native Gauge Meter props.
 */
export const adaptEChartsGaugeMeterProps = ({
  data,
  colors,
  options,
  effect,
  showDownload,
  downloadPlacement,
  customStyles,
  className,
  testId,
}: EngineRendererProps): GaugeMeterProps => {
  const resolvedOptions = resolveOptions(options);

  return compactObject({
    labels: data.labels.map(String),
    data: resolveData(data),
    value: resolveValue(resolvedOptions),
    colors: resolveColors(colors),
    options: resolvedOptions,
    effect: resolveEffect(effect),
    showDownload,
    downloadPlacement,
    rendererCustomStyles: customStyles,
    className,
    testId,
  });
};
