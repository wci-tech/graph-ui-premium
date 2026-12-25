import { isEmptyString, isString } from '@wci-tech/core-ui-premium';

import type { ChartData } from '@/engines/engine.types';
import {
  assertFiniteDefaultValue,
  assertValidRow,
  type DataTransformer,
  getOwnValue,
  parseData,
  resolveLabel,
  resolveNumber,
} from '@/engines/transformers/shared';

import type { TreemapChartTransformerConfig } from './TreemapChart.types';

export type { TreemapChartTransformerConfig } from './TreemapChart.types';

/**
 * Transforms raw Treemap records into the shared ChartData format.
 *
 * Supports JSON strings and arrays of records containing individual
 * numeric values or arrays of numeric values for grouped rectangles.
 *
 * Preserves series order and optional series colors.
 * Invalid or negative values use the configured default value.
 *
 * @param input - Raw JSON string or array of Treemap records.
 * @param config - Treemap transformer configuration.
 * @returns Shared chart data compatible with both chart engines.
 */
export const transformTreemapChartData: DataTransformer<
  TreemapChartTransformerConfig,
  ChartData
> = (
  input,
  { labelKey = 'label', valueKey = 'value', colorKey = 'color', labels = [], defaultValue = 0 },
) => {
  assertFiniteDefaultValue(defaultValue);

  if (defaultValue < 0) {
    throw new RangeError('[TreemapChart] Default value must be non-negative.');
  }

  const series = parseData(input).map((row, index) => {
    assertValidRow(row, index);

    const rawValue = getOwnValue(row, valueKey);
    const color = getOwnValue(row, colorKey);
    const values = Array.isArray(rawValue) ? rawValue : [rawValue];

    return {
      label: resolveLabel(getOwnValue(row, labelKey)),
      data: values.map((value) => {
        const resolvedValue = resolveNumber(value, defaultValue);

        return resolvedValue >= 0 ? resolvedValue : defaultValue;
      }),
      ...(isString(color) && !isEmptyString(color) ? { color } : {}),
    };
  });

  return {
    labels: [...labels],
    series,
  };
};
