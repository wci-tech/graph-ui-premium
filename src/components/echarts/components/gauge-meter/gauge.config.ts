import { isFinite } from '@wci-tech/core-ui-premium';
import type { EChartsOption, GaugeSeriesOption } from 'echarts';

import type { EChartsDefinition } from '@/components/echarts/ECharts.types';

import { GAUGE_METER_CONFIG } from './base/BaseGaugeMeter.constants';
import { getGaugeMeterTotal, resolveGaugeMeterRange } from './base/BaseGaugeMeter.utils';
import type { GaugeMeterOptions, GaugeMeterResolvedColors } from './GaugeMeter.types';

interface GaugeDefinition {
  readonly labels: string[];
  readonly data: number[];
  readonly value: number;
  readonly colors: GaugeMeterResolvedColors;
  readonly options?: GaugeMeterOptions;
}

/** Extracts the native gauge configuration from the normalized engine definition. */
const resolveGaugeDefinition = (definition: EChartsDefinition): GaugeDefinition | undefined => {
  const colors = definition['gaugeMeterColors'] as GaugeMeterResolvedColors | undefined;

  if (!colors || colors.series.length === 0) return undefined;

  const options = definition['gaugeMeterOptions'] as GaugeMeterOptions | undefined;

  return {
    labels: definition.labels ?? [],
    data: (definition['data'] as number[] | undefined) ?? [],
    value: typeof definition['value'] === 'number' ? definition['value'] : 0,
    colors,
    ...(options ? { options } : {}),
  };
};

/** Converts segment widths into cumulative native axis color stops. */
const createAxisColors = (data: number[], colors: GaugeMeterResolvedColors): [number, string][] => {
  const total = getGaugeMeterTotal(data);

  if (total <= 0) return [[1, colors.axisLine]];

  let cumulativeValue = 0;

  return data.flatMap((value, index): [number, string][] => {
    if (!isFinite(value) || value <= 0) return [];

    cumulativeValue += value;

    return [
      [
        Math.min(cumulativeValue / total, 1),
        colors.series[index % colors.series.length] ?? colors.axisLine,
      ],
    ];
  });
};

const formatValue = (value: number): string => String(Number(value.toPrecision(6)));

/** Creates a responsive native gauge with inner scale labels and a centered pointer. */
const createGaugeSeries = ({
  labels,
  data,
  value,
  colors,
  options,
}: GaugeDefinition): GaugeSeriesOption => {
  const { min, max } = resolveGaugeMeterRange(data, options?.min, options?.max);
  const startAngle = isFinite(options?.startAngle)
    ? options.startAngle
    : GAUGE_METER_CONFIG.startAngle;
  const endAngle = isFinite(options?.endAngle) ? options.endAngle : GAUGE_METER_CONFIG.endAngle;
  const difference = startAngle - endAngle;
  const sweep = Math.min(
    360,
    difference > 0 ? difference : ((difference % 360) + 360) % 360 || 360,
  );
  const requestedDivisions = options?.splitNumber ?? GAUGE_METER_CONFIG.splitNumber;
  const splitNumber = isFinite(requestedDivisions)
    ? Math.max(1, Math.min(100, Math.round(requestedDivisions)))
    : GAUGE_METER_CONFIG.splitNumber;
  const unit = options?.unit ?? '';
  const labelColor = options?.boundaryLabelColor ?? colors.label;

  return {
    type: 'gauge',
    min,
    max,
    splitNumber,
    startAngle,
    endAngle: startAngle - sweep,
    radius: options?.radius ?? GAUGE_METER_CONFIG.radius,
    center:
      options?.center ??
      (sweep > 180 ? GAUGE_METER_CONFIG.fullDialCenter : GAUGE_METER_CONFIG.center),

    axisLine: {
      roundCap: false,
      lineStyle: {
        width: options?.axisLineWidth ?? GAUGE_METER_CONFIG.axisLineWidth,
        color: createAxisColors(data, colors),
      },
    },

    pointer: {
      show: true,
      length: options?.pointerLength ?? GAUGE_METER_CONFIG.pointerLength,
      width: options?.pointerWidth ?? GAUGE_METER_CONFIG.pointerWidth,
      itemStyle: { color: colors.needle },
    },

    anchor: {
      show: true,
      showAbove: true,
      size: GAUGE_METER_CONFIG.anchorSize,
      itemStyle: { color: colors.needle, borderWidth: 0 },
    },

    axisTick: {
      show: options?.showBoundaryLabels !== false,
      splitNumber: 4,
      distance: GAUGE_METER_CONFIG.axisTickDistance,
      length: GAUGE_METER_CONFIG.axisTickLength,
      lineStyle: { color: labelColor, width: GAUGE_METER_CONFIG.axisTickWidth },
    },

    splitLine: {
      show: options?.showBoundaryLabels !== false,
      distance: GAUGE_METER_CONFIG.splitLineDistance,
      length: GAUGE_METER_CONFIG.splitLineLength,
      lineStyle: { color: labelColor, width: GAUGE_METER_CONFIG.splitLineWidth },
    },

    axisLabel: {
      show: options?.showBoundaryLabels !== false,
      distance: GAUGE_METER_CONFIG.axisLabelDistance,
      color: labelColor,
      fontSize: GAUGE_METER_CONFIG.axisLabelFontSize,
      formatter: formatValue,
    },

    title: {
      show: true,
      offsetCenter: sweep > 180 ? [0, '92%'] : GAUGE_METER_CONFIG.titleOffsetCenter,
      color: colors.scoreLabel,
      fontSize: GAUGE_METER_CONFIG.titleFontSize,
      fontWeight: 400,
    },

    detail: {
      show: true,
      offsetCenter: sweep > 180 ? [0, '72%'] : GAUGE_METER_CONFIG.detailOffsetCenter,
      color: colors.score,
      fontSize: GAUGE_METER_CONFIG.detailFontSize,
      fontWeight: options?.boldScore === false ? 400 : 700,
      formatter: (currentValue: number) => `${currentValue}${unit}`,
    },

    data: [{ value, name: options?.label ?? labels[0] ?? 'Score' }],
  };
};

/**
 * Renders optional cumulative segment boundaries using native gauge titles.
 * The extra series is silent and has no dial or pointer of its own.
 */
const createSegmentLabelSeries = (
  definition: GaugeDefinition,
  series: GaugeSeriesOption,
): GaugeSeriesOption | undefined => {
  const { data, colors, options } = definition;
  const total = getGaugeMeterTotal(data);

  if (options?.showSegmentLabels !== true || total <= 0) return undefined;

  const { min, max } = resolveGaugeMeterRange(data, options.min, options.max);
  const start = series.startAngle ?? GAUGE_METER_CONFIG.startAngle;
  const end = series.endAngle ?? GAUGE_METER_CONFIG.endAngle;
  const radius = options.showBoundaryLabels === false ? 0.72 : 0.52;
  let cumulative = 0;

  const labels = data.flatMap((item) => {
    if (!isFinite(item) || item <= 0) return [];

    cumulative += item;

    if (cumulative >= total) return [];

    const ratio = cumulative / total;
    const angle = ((start - (start - end) * ratio) * Math.PI) / 180;
    const value = min + (max - min) * ratio;
    const offsetCenter: [string, string] = [
      `${Math.cos(angle) * radius * 100}%`,
      `${-Math.sin(angle) * radius * 100}%`,
    ];

    return [{ name: formatValue(value), value, title: { offsetCenter } }];
  });

  if (!labels.length) return undefined;

  return {
    ...series,
    id: 'gauge-segment-labels',
    silent: true,
    animation: false,
    tooltip: { show: false },
    axisLine: { show: false },
    axisTick: { show: false },
    splitLine: { show: false },
    axisLabel: { show: false },
    anchor: { show: false },
    pointer: { show: false },
    detail: { show: false },
    title: {
      show: true,
      color: options.segmentLabelColor ?? colors.label,
      fontSize: GAUGE_METER_CONFIG.segmentLabelFontSize,
      fontWeight: 600,
    },
    data: labels,
  };
};

export const getGaugeConfig = (definition: EChartsDefinition): EChartsOption => {
  const gaugeDefinition = resolveGaugeDefinition(definition);

  if (!gaugeDefinition) return {};

  const { colors, options } = gaugeDefinition;
  const series = createGaugeSeries(gaugeDefinition);
  const segmentLabels = createSegmentLabelSeries(gaugeDefinition, series);

  return {
    tooltip: {
      trigger: 'item',
      renderMode: 'richText',
      backgroundColor: colors.tooltipBackground,
      borderColor: colors.tooltipBorder,
      textStyle: { color: colors.tooltipText },
      formatter: (params) => {
        const item = Array.isArray(params) ? params[0] : params;

        if (!item) return '';

        return `${String(item.name)}: ${String(item.value)}${options?.unit ?? ''}`;
      },
    },
    series: segmentLabels ? [series, segmentLabels] : [series],
  };
};
