import { isEmptyString, isFinite, isString } from '@wci-tech/core-ui-premium';

import type { ChartBubbleTuple, ChartData, ChartScatterPoint } from '@/engines/engine.types';
import {
  assertFiniteDefaultValue,
  getOwnValue,
  isRecord,
  resolveNumber,
} from '@/engines/transformers/shared';

import type {
  BubbleChartTransformerConfig,
  ScatterChartTransformerConfig,
} from './ScatterChart.types';

export type { ScatterChartTransformerConfig } from './ScatterChart.types';

const transformPointSeries = (
  input: unknown,
  resolveSeries: (points: readonly unknown[]) => ChartScatterPoint[] | ChartBubbleTuple[],
): ChartData => {
  let source: unknown = input;

  if (isString(input)) {
    try {
      source = JSON.parse(input);
    } catch {
      throw new TypeError('Invalid JSON data.');
    }
  }

  if (!isRecord(source) || !Array.isArray(source['series'])) {
    throw new TypeError('Chart data must contain a series array.');
  }

  return {
    labels: [],
    series: source['series'].map((item, index) => {
      if (!isRecord(item) || !isString(item['label']) || !Array.isArray(item['data'])) {
        throw new TypeError(`Invalid chart series at index ${index}.`);
      }

      return {
        label: item['label'],
        data: resolveSeries(item['data']),
        ...(isString(item['color']) && !isEmptyString(item['color'])
          ? { color: item['color'] }
          : {}),
        ...(isString(item['pointColor']) && !isEmptyString(item['pointColor'])
          ? { pointColor: item['pointColor'] }
          : {}),
        ...(isFinite(item['pointRadius'])
          ? { pointRadius: item['pointRadius'] }
          : {}),
        ...(isFinite(item['borderWidth'])
          ? { borderWidth: item['borderWidth'] }
          : {}),
      };
    }),
  };
};

/**
 * Transforms raw Scatter Chart data into engine-compatible x/y series.
 *
 * Supports JSON strings, point objects and numeric x/y tuples.
 * Preserves supported series-level styling properties.
 *
 * @param input - Raw Scatter Chart data.
 * @param config - Point property mappings and numeric fallback.
 * @returns Normalized chart data.
 * @throws {TypeError} If the input or point structure is invalid.
 */
export const transformScatterChartData = (
  input: unknown,
  { xKey = 'x', yKey = 'y', defaultValue = 0 }: ScatterChartTransformerConfig = {},
): ChartData => {
  assertFiniteDefaultValue(defaultValue);

  return transformPointSeries(input, (points) =>
    points.map((point): ChartScatterPoint => {
      if (Array.isArray(point) && point.length === 2) {
        return {
          x: resolveNumber(point[0], defaultValue),
          y: resolveNumber(point[1], defaultValue),
        };
      }

      if (isRecord(point)) {
        return {
          x: resolveNumber(getOwnValue(point, xKey), defaultValue),
          y: resolveNumber(getOwnValue(point, yKey), defaultValue),
        };
      }

      throw new TypeError('Invalid scatter chart data point.');
    }),
  );
};

/**
 * Transforms raw Bubble Chart data into engine-compatible x/y/value tuples.
 *
 * @param input - Raw Bubble Chart data.
 * @param config - Point property mappings and numeric fallback.
 * @returns Normalized chart data.
 * @throws {TypeError} If the input or point structure is invalid.
 */
export const transformBubbleData = (
  input: unknown,
  {
    xKey = 'x',
    yKey = 'y',
    valueKey = 'value',
    defaultValue = 0,
  }: BubbleChartTransformerConfig = {},
): ChartData => {
  assertFiniteDefaultValue(defaultValue);

  return transformPointSeries(input, (points) =>
    points.map((point): ChartBubbleTuple => {
      if (Array.isArray(point) && point.length === 3) {
        return [
          resolveNumber(point[0], defaultValue),
          resolveNumber(point[1], defaultValue),
          resolveNumber(point[2], defaultValue),
        ];
      }

      if (isRecord(point)) {
        return [
          resolveNumber(getOwnValue(point, xKey), defaultValue),
          resolveNumber(getOwnValue(point, yKey), defaultValue),
          resolveNumber(getOwnValue(point, valueKey), defaultValue),
        ];
      }

      throw new TypeError('Invalid bubble chart data point.');
    }),
  );
};