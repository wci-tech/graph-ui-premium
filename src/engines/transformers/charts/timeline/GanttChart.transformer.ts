import { isEmptyString, isFinite, isString } from '@wci-tech/core-ui-premium';

import type { ChartData, ChartGanttTask } from '@/engines/engine.types';
import {
  assertValidRow,
  type DataTransformer,
  getOwnValue,
  parseData,
  resolveLabel,
} from '@/engines/transformers/shared';

import type { GanttChartTransformerConfig } from './GanttChart.types';

export type { GanttChartTransformerConfig } from './GanttChart.types';

const resolveDate = (value: unknown): string | number => {
  if (value instanceof Date && isFinite(value.getTime())) {
    return value.toISOString();
  }

  if (isFinite(value)) return value;

  if (isString(value) && !isEmptyString(value) && isFinite(Date.parse(value))) {
    return value;
  }

  throw new TypeError('Invalid Gantt chart date value.');
};

/**
 * Transforms raw task data into engine-compatible Gantt chart data.
 *
 * Supports arrays and JSON-encoded arrays with configurable property
 * mappings for task labels, start dates, end dates, and colors.
 *
 * Supports date strings, numeric timestamps, and Date objects.
 * Invalid date values are rejected instead of using fallback values.
 *
 * @param {unknown} input - The raw Gantt chart data.
 * @param {GanttChartTransformerConfig} config - The transformer configuration.
 * @returns {ChartData} The normalized Gantt chart data.
 * @throws {TypeError} If the input, data rows, or task dates are invalid.
 */
export const transformGanttChartData: DataTransformer<GanttChartTransformerConfig, ChartData> = (
  input,
  { label, labelKey = 'label', startKey = 'start', endKey = 'end', colorKey = 'color' },
) => {
  const tasks: ChartGanttTask[] = parseData(input).map((row, index) => {
    assertValidRow(row, index);

    const color = getOwnValue(row, colorKey);

    return {
      label: resolveLabel(getOwnValue(row, labelKey)),
      start: resolveDate(getOwnValue(row, startKey)),
      end: resolveDate(getOwnValue(row, endKey)),
      ...(isString(color) && !isEmptyString(color) ? { color } : {}),
    };
  });

  return {
    labels: tasks.map((task) => task.label),
    series: [
      {
        label,
        data: tasks,
      },
    ],
  };
};
