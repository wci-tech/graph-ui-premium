import { isEmptyString, isFinite, isString } from '@wci-tech/core-ui-premium';

import type { ChartCandlestickPoint, ChartData } from '@/engines/engine.types';
import type { DataTransformer } from '@/engines/transformers/shared';
import {
  assertValidRow,
  getOwnValue,
  parseData,
  resolveNumber,
} from '@/engines/transformers/shared';

import type { CandlestickChartTransformerConfig } from './CandlestickChart.types';

/**
 * Resolves a financial value to a finite number.
 *
 * Unlike standard chart transformers, invalid financial values are rejected
 * instead of being replaced with a numeric fallback.
 *
 * @param {unknown} value - The financial value to resolve.
 * @param {string} key - The source property key.
 * @param {number} index - The zero-based index of the data row.
 * @returns {number} The resolved finite number.
 * @throws {TypeError} If the value is not a valid finite number.
 */
const resolveFinancialNumber = (value: unknown, key: string, index: number): number => {
  const number = resolveNumber(value, Number.NaN);

  if (!isFinite(number)) {
    throw new TypeError(`Invalid candlestick value for "${key}" at index ${index}.`);
  }

  return number;
};

/**
 * Resolves a candlestick date to a string or numeric timestamp.
 *
 * Valid Date instances are converted to ISO strings, while non-empty
 * strings and finite numeric timestamps are preserved.
 *
 * @param {unknown} value - The date value to resolve.
 * @param {number} index - The zero-based index of the data row.
 * @returns {string | number} The resolved date or timestamp.
 * @throws {TypeError} If the date value is invalid.
 */
const resolveDate = (value: unknown, index: number): string | number => {
  if (value instanceof Date && isFinite(value.getTime())) {
    return value.toISOString();
  }

  if (isString(value) && !isEmptyString(value)) return value;
  if (isFinite(value)) return value;

  throw new TypeError(`Invalid candlestick date at index ${index}.`);
};

/**
 * Transforms raw financial data into engine-compatible candlestick chart data.
 *
 * Supports arrays and JSON-encoded arrays with configurable property mappings
 * for date, open, high, low, close, and volume values.
 *
 * @param {unknown} input - The raw financial data.
 * @param {CandlestickChartTransformerConfig} config - The transformer configuration.
 * @returns {ChartData} The normalized candlestick chart data.
 * @throws {TypeError} If the input, data rows, dates, or financial values are invalid.
 */
export const transformCandlestickChartData: DataTransformer<
  CandlestickChartTransformerConfig,
  ChartData
> = (
  input,
  {
    label,
    dateKey = 't',
    openKey = 'o',
    highKey = 'h',
    lowKey = 'l',
    closeKey = 'c',
    volumeKey = 'v',
  },
) => {
    const points: ChartCandlestickPoint[] = parseData(input).map((row, index) => {
      assertValidRow(row, index);

      return {
        t: resolveDate(getOwnValue(row, dateKey), index),
        o: resolveFinancialNumber(getOwnValue(row, openKey), openKey, index),
        h: resolveFinancialNumber(getOwnValue(row, highKey), highKey, index),
        l: resolveFinancialNumber(getOwnValue(row, lowKey), lowKey, index),
        c: resolveFinancialNumber(getOwnValue(row, closeKey), closeKey, index),
        v: resolveFinancialNumber(getOwnValue(row, volumeKey), volumeKey, index),
      };
    });

    return {
      labels: points.map((point) => String(point.t)),
      series: [
        {
          label,
          data: points,
        },
      ],
    };
  };
