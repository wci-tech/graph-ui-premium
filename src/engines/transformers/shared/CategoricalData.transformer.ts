import type { ChartData, ChartSeriesItem } from '@/engines/engine.types';

import {
  assertFiniteDefaultValue,
  assertValidRow,
  getOwnValue,
  parseData,
  resolveLabel,
  resolveNumber,
} from './Transformer.utils';

type CategoricalChartSeriesConfig = Omit<ChartSeriesItem, 'data'> & {
  readonly key: string;
};

interface CategoricalChartTransformerConfig {
  readonly labelKey: string;
  readonly series: readonly CategoricalChartSeriesConfig[];
  readonly defaultValue?: number;
}

/**
 * Transforms raw categorical data into engine-compatible chart data.
 *
 * Provides common transformation logic for chart groups that use
 * categorical labels and numeric series, including Cartesian and
 * circular charts.
 *
 * Supports arrays and JSON-encoded arrays with configurable property
 * mappings. Invalid numeric values use the configured fallback.
 *
 * @param {unknown} input - The raw chart data.
 * @param {CategoricalChartTransformerConfig} config - The transformer configuration.
 * @returns {ChartData} The normalized categorical chart data.
 * @throws {TypeError} If the input, data rows, or default value are invalid.
 */
export const transformCategoricalChartData = (
  input: unknown,
  { labelKey, series, defaultValue = 0 }: CategoricalChartTransformerConfig,
): ChartData => {
  assertFiniteDefaultValue(defaultValue);

  const rows = parseData(input).map((row, index) => {
    assertValidRow(row, index);

    return row;
  });

  return {
    labels: rows.map((row) => resolveLabel(getOwnValue(row, labelKey))),
    series: series.map(({ key, ...seriesConfig }) => ({
      ...seriesConfig,
      data: rows.map((row) => resolveNumber(getOwnValue(row, key), defaultValue)),
    })),
  };
};
