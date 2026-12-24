import { isEmptyString, isString } from '@wci-tech/core-ui-premium';

import type { ChartData, ChartSunburstPoint } from '@/engines/engine.types';
import {
  assertFiniteDefaultValue,
  assertValidRow,
  type DataTransformer,
  getOwnValue,
  parseData,
  resolveLabel,
  resolveNumber,
} from '@/engines/transformers/shared';

import type { SunburstChartTransformerConfig } from './SunburstChart.types';

export type { SunburstChartTransformerConfig } from './SunburstChart.types';

/**
 * Recursively transforms hierarchical records into Sunburst chart nodes.
 *
 * Parent nodes retain optional values so the renderer can calculate
 * their totals from child nodes. Leaf nodes use the configured default
 * value when a valid numeric value is unavailable.
 *
 * @param input - Raw hierarchical records.
 * @param config - Resolved transformer configuration.
 * @returns Normalized Sunburst chart nodes.
 */
const transformNodes = (
  input: unknown[],
  config: Required<SunburstChartTransformerConfig>,
): ChartSunburstPoint[] => {
  const { nameKey, valueKey, childrenKey, colorKey, defaultValue } = config;

  return input.map((row, index) => {
    assertValidRow(row, index);

    const name = resolveLabel(getOwnValue(row, nameKey));
    const value = getOwnValue(row, valueKey);
    const color = getOwnValue(row, colorKey);
    const rawChildren = getOwnValue(row, childrenKey);

    const children = Array.isArray(rawChildren) ? transformNodes(rawChildren, config) : [];

    return {
      name,
      ...(value !== undefined && value !== null
        ? { value: resolveNumber(value, defaultValue) }
        : children.length === 0
          ? { value: defaultValue }
          : {}),
      ...(children.length > 0 ? { children } : {}),
      ...(isString(color) && !isEmptyString(color) ? { color } : {}),
    };
  });
};

/**
 * Transforms raw hierarchical data into the shared ChartData format.
 *
 * Supports JSON strings and arrays of records with configurable
 * node name, value, children and optional color keys.
 *
 * Preserves arbitrary hierarchy depth, explicit parent values,
 * node ordering and custom node colors.
 *
 * @param input - Raw JSON string or array of hierarchical records.
 * @param config - Sunburst transformer configuration.
 * @returns Shared chart data compatible with the Sunburst renderer.
 */
export const transformSunburstChartData: DataTransformer<
  SunburstChartTransformerConfig,
  ChartData
> = (
  input,
  {
    label,
    nameKey = 'name',
    valueKey = 'value',
    childrenKey = 'children',
    colorKey = 'color',
    defaultValue = 0,
  },
) => {
  assertFiniteDefaultValue(defaultValue);

  const nodes = transformNodes(parseData(input), {
    label,
    nameKey,
    valueKey,
    childrenKey,
    colorKey,
    defaultValue,
  });

  return {
    labels: [],
    series: [
      {
        label,
        data: nodes,
      },
    ],
  };
};
