import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import {
  resolveGaugeMeterColors,
  createGaugeMeterDefinition,
  mergeGaugeMeterOptions,
  getGaugeMeterTotal,
  resolveGaugeMeterRange,
  resolveGaugeMeterValue,
} from '@/components/echarts/components/gauge-meter/base/BaseGaugeMeter.utils';

const root = () => {
  const element = document.createElement('div');
  for (const key of [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)]) {
    element.style.setProperty(key, '#123456');
  }
  element.style.setProperty('--custom', '#abcdef');
  element.style.setProperty('--nested', 'var(--custom)');
  return element;
};
const overrides = {
  series: ['var(--custom)', 'var(--missing, #ffffff)'],
  needle: '#111111',
  label: '#222222',
  score: '#333333',
  scoreLabel: '#777777',
  axisLine: '#888888',
  tooltipBackground: '#444444',
  tooltipText: '#555555',
  tooltipBorder: '#666666',
};
const colors = resolveGaugeMeterColors(root(), overrides);

describe('resolveGaugeMeterColors', () => {
  it('reads defaults and handles empty and missing palettes', () => {
    const expected = {
      series: CHART_COLOR_VARIABLES.map(() => '#123456'),
      needle: '#123456',
      label: '#123456',
      score: '#123456',
      scoreLabel: '#123456',
      axisLine: '#123456',
      tooltipBackground: '#123456',
      tooltipText: '#123456',
      tooltipBorder: '#123456',
    };
    expect(resolveGaugeMeterColors(root())).toEqual(expected);
    expect(resolveGaugeMeterColors(root(), {})).toEqual(expected);
    expect(resolveGaugeMeterColors(root(), { series: [] })).toEqual(expected);
  });
  it('resolves custom tokens and fallback colors', () => {
    expect(colors).toEqual({ ...overrides, series: ['#abcdef', '#ffffff'] });
    expect(resolveGaugeMeterColors(root(), { series: ['  #123456  '] }).series).toEqual([
      '#123456',
    ]);
    expect(resolveGaugeMeterColors(root(), { series: ['var(--nested)'] }).series).toEqual([
      '#abcdef',
    ]);
  });
  it('rejects missing variables', () => {
    expect(() => resolveGaugeMeterColors(document.createElement('div'))).toThrow(
      /Missing required/,
    );
    expect(() => resolveGaugeMeterColors(root(), { series: ['var(--missing)'] })).toThrow();
  });
  it('returns the color if the regular expression has no variable capture', () => {
    const color = 'var(--custom)';
    const element = root();
    const original = String.prototype.match;
    const spy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
      this: string,
      pattern,
    ) {
      if (String(this) === color && pattern instanceof RegExp) return [color];
      return Reflect.apply(original, this, [pattern]) as RegExpMatchArray | null;
    });
    try {
      expect(resolveGaugeMeterColors(element, { series: [color] }).series).toEqual([color]);
    } finally {
      spy.mockRestore();
    }
  });
});

describe('gauge values and ranges', () => {
  it('totals finite nonnegative segments and ignores invalid widths', () => {
    expect(getGaugeMeterTotal([20, -10, NaN, Infinity, 30])).toBe(50);
    expect(getGaugeMeterTotal([])).toBe(0);
  });
  it('resolves default, custom, zero, inverted and overflowing ranges', () => {
    expect(resolveGaugeMeterRange([20, 30])).toEqual({ min: 0, max: 50 });
    expect(resolveGaugeMeterRange([])).toEqual({ min: 0, max: 100 });
    expect(resolveGaugeMeterRange([20], 10, 100)).toEqual({ min: 10, max: 100 });
    expect(resolveGaugeMeterRange([20], 10, 5)).toEqual({ min: 10, max: 30 });
    expect(resolveGaugeMeterRange([Number.MAX_VALUE, Number.MAX_VALUE], NaN, Infinity)).toEqual({
      min: 0,
      max: 100,
    });
  });
  it('preserves zero, falls back to data or minimum and clamps values', () => {
    expect(resolveGaugeMeterValue([20, 30])).toBe(20);
    expect(resolveGaugeMeterValue([20, 30], 0)).toBe(0);
    expect(resolveGaugeMeterValue([], undefined, 100, 10)).toBe(10);
    expect(resolveGaugeMeterValue([20], NaN, 100, 10)).toBe(10);
    expect(resolveGaugeMeterValue([20], 1000, 100, 10)).toBe(100);
    expect(resolveGaugeMeterValue([20], -1, 100, 10)).toBe(10);
  });
});

describe('createGaugeMeterDefinition', () => {
  it('copies labels, normalizes segments and resolves value', () => {
    const labels = ['A', 'B'];
    const result = createGaugeMeterDefinition({ labels, data: [20, -1, NaN], colors });
    expect(result).toEqual({
      type: 'gauge',
      labels,
      data: [20, 0, 0],
      value: 20,
      gaugeMeterColors: colors,
    });
    expect(result.labels).not.toBe(labels);
  });
  it('resolves optional label colors and prioritizes explicit value', () => {
    const options = {
      value: 70,
      min: 0,
      max: 100,
      boundaryLabelColor: 'var(--custom)',
      segmentLabelColor: 'var(--nested)',
    };
    expect(
      createGaugeMeterDefinition({
        labels: [],
        data: [100],
        colors,
        value: 0,
        options,
        element: root(),
      }),
    ).toMatchObject({
      value: 0,
      gaugeMeterOptions: { boundaryLabelColor: '#abcdef', segmentLabelColor: '#abcdef' },
    });
    expect(createGaugeMeterDefinition({ labels: [], data: [100], colors, options })).toMatchObject({
      value: 70,
      gaugeMeterOptions: options,
    });
    expect(
      createGaugeMeterDefinition({ labels: [], data: [100], colors, options: {}, element: root() }),
    ).toMatchObject({ gaugeMeterOptions: {} });
  });
});
describe('mergeGaugeMeterOptions', () => {
  it('keeps generated settings with default height and merges tooltip arrays', () => {
    expect(mergeGaugeMeterOptions({ animation: true })).toEqual({
      animation: true,
      height: 'var(--gauge-meter-height, 360px)',
    });
    expect(
      mergeGaugeMeterOptions(
        { tooltip: { textStyle: { color: 'red' } } },
        { height: 500, tooltip: [{ show: true, textStyle: { fontSize: 12 } }] },
      ),
    ).toMatchObject({
      height: 500,
      tooltip: [{ show: true, textStyle: { color: 'red', fontSize: 12 } }],
    });
    expect(mergeGaugeMeterOptions({}, {})).toMatchObject({ tooltip: { textStyle: {} } });
  });
  it('preserves the generated gauge and merges nested styles while retaining extra series', () => {
    const result = mergeGaugeMeterOptions(
      {
        series: [
          {
            type: 'gauge',
            axisLine: { lineStyle: { width: 20 } },
            pointer: { itemStyle: { color: 'red' } },
            detail: { show: true },
            data: [{ value: 12 }],
          },
          { type: 'gauge', id: 'labels' },
        ],
      },
      {
        series: [
          {
            type: 'gauge',
            axisLine: { lineStyle: { color: [[1, 'blue']] } },
            pointer: { itemStyle: { borderWidth: 2 } },
            detail: { fontSize: 20 },
            axisLabel: { show: false },
          },
          { type: 'bar', id: 'extra' },
        ],
      },
    );
    expect(result.series).toMatchObject([
      {
        type: 'gauge',
        axisLine: { lineStyle: { width: 20, color: [[1, 'blue']] } },
        pointer: { itemStyle: { color: 'red', borderWidth: 2 } },
        detail: { show: true, fontSize: 20 },
        data: [{ value: 12 }],
      },
      { id: 'labels' },
      { id: 'extra' },
    ]);
    expect(
      mergeGaugeMeterOptions(
        { series: { type: 'gauge' } },
        {
          series: {
            type: 'gauge',
            axisLine: { lineStyle: { width: 8 } },
            pointer: { itemStyle: { color: 'blue' } },
          },
        },
      ).series,
    ).toMatchObject([{ type: 'gauge', pointer: { itemStyle: { color: 'blue' } } }]);
  });
  it('passes through absent and non-gauge overrides', () => {
    expect(mergeGaugeMeterOptions({}, { series: [{ type: 'gauge' }] }).series).toEqual([
      { type: 'gauge' },
    ]);
    expect(mergeGaugeMeterOptions({ series: [{ type: 'gauge' }] }, { series: [] }).series).toEqual(
      [],
    );
    expect(
      mergeGaugeMeterOptions({ series: [{ type: 'gauge' }] }, { series: { type: 'bar' } }).series,
    ).toEqual({ type: 'bar' });
    expect(
      mergeGaugeMeterOptions({ series: [{ type: 'gauge' }] }, {
        series: [{ detail: { show: true } }],
      } as unknown as NonNullable<Parameters<typeof mergeGaugeMeterOptions>[1]>).series,
    ).toMatchObject([{ type: 'gauge', detail: { show: true } }]);
  });
});
