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

import type { FunnelChartTransformerConfig } from './FunnelChart.types';

export type { FunnelChartTransformerConfig } from './FunnelChart.types';

/**
 * Transforms raw funnel data into the shared ChartData format.
 *
 * Supports JSON strings and arrays of records with configurable
 * stage label and numeric value keys.
 *
 * Preserves the original stage order and replaces invalid numeric
 * values with the configured default value.
 *
 * @param input - Raw JSON string or array of funnel records.
 * @param config - Funnel chart transformer configuration.
 * @returns Shared chart data compatible with both chart engines.
 */
export const transformFunnelChartData: DataTransformer<FunnelChartTransformerConfig, ChartData> = (
  input,
  { label, labelKey = 'label', valueKey = 'value', defaultValue = 0 },
) => {
  assertFiniteDefaultValue(defaultValue);

  const points = parseData(input).map((row, index) => {
    assertValidRow(row, index);

    return {
      label: resolveLabel(getOwnValue(row, labelKey)),
      value: resolveNumber(getOwnValue(row, valueKey), defaultValue),
    };
  });

  return {
    labels: points.map((point) => point.label),
    series: [
      {
        label,
        data: points.map((point) => point.value),
      },
    ],
  };
};
