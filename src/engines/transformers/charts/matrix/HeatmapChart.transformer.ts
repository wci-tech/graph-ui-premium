import { isEmptyString, isString } from '@wci-tech/core-ui-premium';

import type { ChartData, ChartHeatmapPoint } from '@/engines/engine.types';
import {
  assertFiniteDefaultValue,
  assertValidRow,
  type DataTransformer,
  getOwnValue,
  parseData,
  resolveLabel,
  resolveNumber,
} from '@/engines/transformers/shared';

import type { HeatmapChartTransformerConfig } from './HeatmapChart.types';

export type { HeatmapChartTransformerConfig } from './HeatmapChart.types';

/**
 * Transforms raw heatmap data into the shared ChartData format.
 *
 * Supports JSON strings and arrays of records with configurable
 * X-axis, Y-axis, intensity and optional cell color keys.
 *
 * X-axis labels are deduplicated while preserving their original order.
 * Invalid numeric values are replaced with the configured default value.
 *
 * @param input - Raw JSON string or array of heatmap records.
 * @param config - Heatmap transformer configuration.
 * @returns Shared chart data compatible with both chart engines.
 */
export const transformHeatmapChartData: DataTransformer<
  HeatmapChartTransformerConfig,
  ChartData
> = (
  input,
  { label, xKey = 'x', yKey = 'y', valueKey = 'v', colorKey = 'color', defaultValue = 0 },
) => {
  assertFiniteDefaultValue(defaultValue);

  const points: ChartHeatmapPoint[] = parseData(input).map((row, index) => {
    assertValidRow(row, index);

    const color = getOwnValue(row, colorKey);

    return {
      x: resolveLabel(getOwnValue(row, xKey)),
      y: resolveLabel(getOwnValue(row, yKey)),
      v: resolveNumber(getOwnValue(row, valueKey), defaultValue),
      ...(isString(color) && !isEmptyString(color) ? { color } : {}),
    };
  });

  return {
    labels: Array.from(new Set(points.map((point) => point.x))),
    series: [
      {
        label,
        data: points,
      },
    ],
  };
};
