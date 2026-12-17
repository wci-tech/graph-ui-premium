import { isEmptyString, isFinite, isObject, isString } from '@wci-tech/core-ui-premium';

import type { TransformerRow } from './Transformer.types';

/**
 * Determines whether a value is a plain object suitable for chart data transformation.
 *
 * Accepts objects with either Object.prototype or a null prototype.
 * Excludes arrays, class instances, and other non-plain objects.
 *
 * @param {unknown} value - The value to validate.
 * @returns {boolean} Whether the value is a valid transformer row.
 */
export const isRecord = (value: unknown): value is TransformerRow => {
  if (!isObject(value)) return false;

  const prototype = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
};

/**
 * Parses and validates chart data from an array or a JSON string.
 *
 * JSON strings are deserialized before validation. The resulting data
 * must be an array to be processed by chart transformers.
 *
 * @param {unknown} input - The raw data array or JSON-encoded array.
 * @returns {unknown[]} The parsed and validated data array.
 * @throws {TypeError} If the JSON string is invalid.
 * @throws {TypeError} If the resolved data is not an array.
 */
export const parseData = (input: unknown): unknown[] => {
  let data: unknown = input;

  if (isString(input)) {
    try {
      data = JSON.parse(input);
    } catch {
      throw new TypeError('Invalid JSON data.');
    }
  }

  if (!Array.isArray(data)) {
    throw new TypeError('Data must be an array.');
  }

  return data;
};

/**
 * Resolves an unknown value to a finite number.
 *
 * Returns finite numeric values directly and converts non-empty numeric
 * strings to numbers. Invalid or non-finite values use the provided fallback.
 *
 * @param {unknown} value - The value to resolve.
 * @param {number} [defaultValue=0] - The fallback value for invalid numeric input.
 * @returns {number} The resolved numeric value or the fallback value.
 */
export const resolveNumber = (value: unknown, defaultValue = 0): number => {
  if (isFinite(value)) return value;

  if (isString(value) && !isEmptyString(value)) {
    const parsed = Number(value);

    return isFinite(parsed) ? parsed : defaultValue;
  }

  return defaultValue;
};

/**
 * Resolves an unknown value to a chart-compatible label.
 *
 * Preserves string values and converts finite numbers to strings.
 * Unsupported values are resolved to an empty string.
 *
 * @param {unknown} value - The value to resolve as a label.
 * @returns {string} The resolved label or an empty string.
 */
export const resolveLabel = (value: unknown): string => {
  if (isString(value)) return value;

  return isFinite(value) ? String(value) : '';
};

/**
 * Retrieves the value of an object's own property.
 *
 * Prevents inherited prototype properties from being accessed during
 * chart data transformation.
 *
 * @param {TransformerRow} row - The transformer data row.
 * @param {string} key - The property key to retrieve.
 * @returns {unknown} The property value or undefined if the property does not exist directly on the row.
 */
export const getOwnValue = (row: TransformerRow, key: string): unknown =>
  Object.prototype.hasOwnProperty.call(row, key) ? row[key] : undefined;

/**
 * Asserts that a value is a valid transformer data row.
 *
 * Narrows the value to TransformerRow after successful validation.
 * Includes the row index in the error message to simplify debugging
 * invalid chart data.
 *
 * @param {unknown} value - The data row to validate.
 * @param {number} index - The zero-based index of the row in the data array.
 * @throws {TypeError} If the value is not a valid transformer row.
 */
export function assertValidRow(value: unknown, index: number): asserts value is TransformerRow {
  if (!isRecord(value)) {
    throw new TypeError(`Invalid data at index ${index}.`);
  }
}

/**
 * Validates that a transformer fallback value is a finite number.
 *
 * Prevents invalid numeric defaults, including NaN and positive or
 * negative Infinity, from being used during chart data transformation.
 *
 * @param {number} value - The default numeric value to validate.
 * @returns {void}
 * @throws {TypeError} If the default value is not a finite number.
 */
export const assertFiniteDefaultValue = (value: number): void => {
  if (!isFinite(value)) {
    throw new TypeError('Default value must be a finite number.');
  }
};
