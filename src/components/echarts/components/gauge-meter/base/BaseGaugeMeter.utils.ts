import { isFinite, isObject, safeTrim } from '@wci-tech/core-ui-premium';
import type { EChartsOption, GaugeSeriesOption } from 'echarts';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';

import type {
  GaugeMeterColors,
  GaugeMeterOptions,
  GaugeMeterResolvedColors,
} from '../GaugeMeter.types';

import { GAUGE_METER_CONFIG } from './BaseGaugeMeter.constants';

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

export interface GaugeMeterDefinition {
  readonly type: 'gauge';
  readonly labels: string[];
  readonly data: number[];
  readonly value: number;
  readonly gaugeMeterColors: GaugeMeterResolvedColors;
  readonly gaugeMeterOptions?: GaugeMeterOptions;
}

const asRecord = (value: unknown): Record<string, unknown> => (isObject(value) ? value : {});

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = safeTrim(styles.getPropertyValue(variableName));

  if (!value) {
    throw new Error(`[GaugeMeter] Missing required CSS variable "${variableName}".`);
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

  throw new Error(`[GaugeMeter] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveTokenColor = (
  styles: CSSStyleDeclaration,
  color: string | undefined,
  variableName: string,
): string =>
  color
    ? resolveColor(styles, color)
    : resolveColor(styles, resolveCssVariable(styles, variableName));

const resolveSeriesColors = (styles: CSSStyleDeclaration, colors?: string[]): string[] =>
  colors?.length
    ? colors.map((color) => resolveColor(styles, color))
    : CHART_COLOR_VARIABLES.map((variableName) =>
        resolveColor(styles, resolveCssVariable(styles, variableName)),
      );

export const resolveGaugeMeterColors = (
  element: HTMLElement,
  colors?: GaugeMeterColors,
): GaugeMeterResolvedColors => {
  const styles = getComputedStyle(element);

  return {
    series: resolveSeriesColors(styles, colors?.series),
    needle: resolveTokenColor(styles, colors?.needle, CHART_TOKEN_VARIABLES.axisText),
    label: resolveTokenColor(styles, colors?.label, CHART_TOKEN_VARIABLES.axisText),
    score: resolveTokenColor(styles, colors?.score, CHART_TOKEN_VARIABLES.axisText),
    scoreLabel: resolveTokenColor(styles, colors?.scoreLabel, CHART_TOKEN_VARIABLES.axisText),
    axisLine: resolveTokenColor(styles, colors?.axisLine, CHART_TOKEN_VARIABLES.grid),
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

/** Resolves the total of the finite, non-negative segment widths. */
export const getGaugeMeterTotal = (data: number[]): number =>
  data.reduce((total, value) => total + (isFinite(value) ? Math.max(0, value) : 0), 0);

/** Resolves the numeric range independently of the proportional segment widths. */
export const resolveGaugeMeterRange = (data: number[], min?: number, max?: number) => {
  const lower = isFinite(min) ? min : GAUGE_METER_CONFIG.min;
  const total = getGaugeMeterTotal(data);
  const fallback = lower + (isFinite(total) && total > 0 ? total : GAUGE_METER_CONFIG.max);
  const upper = isFinite(max) && max > lower ? max : fallback;

  return { min: lower, max: upper };
};

/** Resolves the displayed value, preserving zero and clamping to the configured range. */
export const resolveGaugeMeterValue = (
  data: number[],
  value?: number,
  max?: number,
  min?: number,
): number => {
  const range = resolveGaugeMeterRange(data, min, max);
  const candidate = value ?? data[0] ?? range.min;
  const resolved = isFinite(candidate) ? candidate : range.min;

  return Math.min(Math.max(resolved, range.min), range.max);
};

export const createGaugeMeterDefinition = ({
  labels,
  data,
  value,
  colors,
  options,
  element,
}: {
  readonly labels: string[];
  readonly data: number[];
  readonly value?: number;
  readonly colors: GaugeMeterResolvedColors;
  readonly options?: GaugeMeterOptions;
  readonly element?: HTMLElement;
}): GaugeMeterDefinition => {
  const resolvedValue = resolveGaugeMeterValue(
    data,
    value ?? options?.value,
    options?.max,
    options?.min,
  );

  return {
    type: 'gauge',
    labels: Array.from(labels),
    data: data.map((item) => (isFinite(item) ? Math.max(0, item) : 0)),
    value: resolvedValue,
    gaugeMeterColors: colors,
    ...(options
      ? {
          gaugeMeterOptions: {
            ...options,
            ...(element && options.boundaryLabelColor
              ? {
                  boundaryLabelColor: resolveColor(
                    getComputedStyle(element),
                    options.boundaryLabelColor,
                  ),
                }
              : {}),
            ...(element && options.segmentLabelColor
              ? {
                  segmentLabelColor: resolveColor(
                    getComputedStyle(element),
                    options.segmentLabelColor,
                  ),
                }
              : {}),
          },
        }
      : {}),
  };
};

const mergeTooltip = (generated: unknown, custom: unknown) => ({
  ...asRecord(generated),
  ...asRecord(custom),
  textStyle: {
    ...asRecord(asRecord(generated)['textStyle']),
    ...asRecord(asRecord(custom)['textStyle']),
  },
});

/**
 * Applies native gauge series overrides without discarding generated values,
 * axis colors or labels. Extra consumer series remain untouched.
 */
const mergeGaugeSeries = (
  generated: EChartsOption['series'],
  custom: NonNullable<EChartsOption['series']>,
): NonNullable<EChartsOption['series']> => {
  const defaults = Array.isArray(generated) ? generated : generated ? [generated] : [];
  const overrides = Array.isArray(custom) ? custom : [custom];
  const firstDefault = defaults[0];
  const firstOverride = overrides[0];

  if (!firstDefault || !firstOverride || (firstOverride.type && firstOverride.type !== 'gauge')) {
    return custom;
  }

  const base = asRecord(firstDefault);
  const override = asRecord(firstOverride);
  const merged: Record<string, unknown> = { ...base, ...override };

  for (const key of [
    'axisLine',
    'axisTick',
    'splitLine',
    'axisLabel',
    'pointer',
    'anchor',
    'title',
    'detail',
    'progress',
  ]) {
    if (!isObject(override[key])) continue;

    const baseBlock = asRecord(base[key]);
    const customBlock = asRecord(override[key]);

    merged[key] = {
      ...baseBlock,
      ...customBlock,
      ...(isObject(baseBlock['lineStyle']) || isObject(customBlock['lineStyle'])
        ? {
            lineStyle: {
              ...asRecord(baseBlock['lineStyle']),
              ...asRecord(customBlock['lineStyle']),
            },
          }
        : {}),
      ...(isObject(baseBlock['itemStyle']) || isObject(customBlock['itemStyle'])
        ? {
            itemStyle: {
              ...asRecord(baseBlock['itemStyle']),
              ...asRecord(customBlock['itemStyle']),
            },
          }
        : {}),
    };
  }

  return [merged as unknown as GaugeSeriesOption, ...defaults.slice(1), ...overrides.slice(1)];
};

/** Merges gauge-specific defaults and native renderer overrides. */
export const mergeGaugeMeterOptions = (
  generatedOptions: EChartsOption,
  options?: GaugeMeterOptions,
): GaugeMeterOptions => {
  if (!options) {
    return {
      ...generatedOptions,
      height: `var(--gauge-meter-height, ${GAUGE_METER_CONFIG.height}px)`,
    };
  }

  const {
    value: _value,
    unit: _unit,
    label: _label,
    min: _min,
    max: _max,
    splitNumber: _splitNumber,
    startAngle: _startAngle,
    endAngle: _endAngle,
    radius: _radius,
    center: _center,
    axisLineWidth: _axisLineWidth,
    pointerLength: _pointerLength,
    pointerWidth: _pointerWidth,
    showBoundaryLabels: _showBoundaryLabels,
    showSegmentLabels: _showSegmentLabels,
    boldScore: _boldScore,
    boundaryLabelColor: _boundaryLabelColor,
    segmentLabelColor: _segmentLabelColor,
    chartBackground: _chartBackground,
    tooltip,
    series,
    ...rest
  } = options;

  return {
    ...generatedOptions,
    height: `var(--gauge-meter-height, ${GAUGE_METER_CONFIG.height}px)`,
    ...rest,
    tooltip: Array.isArray(tooltip)
      ? tooltip.map((item) => mergeTooltip(generatedOptions.tooltip, item))
      : mergeTooltip(generatedOptions.tooltip, tooltip),
    ...(series !== undefined ? { series: mergeGaugeSeries(generatedOptions.series, series) } : {}),
  };
};
