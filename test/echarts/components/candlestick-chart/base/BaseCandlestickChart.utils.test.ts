import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { CANDLESTICK_CHART_CONFIG } from '@/components/echarts/components/candlestick-chart/base/BaseCandlestickChart.constants';
import {
  resolveCandlestickChartColors,
  createCandlestickChartDefinition,
  mergeCandlestickChartOptions,
} from '@/components/echarts/components/candlestick-chart/base/BaseCandlestickChart.utils';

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
  up: 'var(--nested)',
  down: 'var(--missing, #ff0000)',
  unchanged: '#888888',
  volumeUp: '#00ff00',
  volumeDown: '#990000',
  axisText: '#111111',
  axisLine: '#222222',
  grid: '#333333',
  crosshair: '#444444',
  crosshairLabelBackground: '#555555',
  crosshairLabelText: '#666666',
  tooltipBackground: '#777777',
  tooltipText: '#888888',
  tooltipBorder: '#999999',
};

describe('resolveCandlestickChartColors', () => {
  it('resolves default tokens and volume fallback colors', () => {
    const colors = resolveCandlestickChartColors(root());
    expect(Object.values(colors).every((value) => value === '#123456')).toBe(true);
    expect(resolveCandlestickChartColors(root(), { up: '#00ff00', down: '#ff0000' })).toMatchObject(
      { volumeUp: '#00ff00', volumeDown: '#ff0000' },
    );
  });

  it('resolves all overrides, nested variables and fallbacks', () => {
    expect(resolveCandlestickChartColors(root(), overrides)).toEqual({
      ...overrides,
      up: '#abcdef',
      down: '#ff0000',
    });
  });

  it('rejects missing tokens and unresolved colors', () => {
    expect(() => resolveCandlestickChartColors(document.createElement('div'))).toThrow(
      /Missing required/,
    );
    expect(() => resolveCandlestickChartColors(root(), { up: 'var(--missing)' })).toThrow(
      /Unable to resolve/,
    );
  });

  it('returns the normalized color when the regex capture is absent', () => {
    const element = root();
    const color = 'var(--custom)';
    const original = String.prototype.match;
    const spy = vi.spyOn(String.prototype, 'match').mockImplementation(function (
      this: string,
      pattern,
    ) {
      if (String(this) === color && pattern instanceof RegExp) return [color];
      return Reflect.apply(original, this, [pattern]) as RegExpMatchArray | null;
    });
    try {
      expect(resolveCandlestickChartColors(element, { ...overrides, up: `  ${color}  ` }).up).toBe(
        color,
      );
    } finally {
      spy.mockRestore();
    }
  });
});

const data = [
  { t: '2026-01-01', o: '10', h: 15, l: 8, c: 12, v: 100 },
  { t: new Date('2026-01-02'), o: 12, h: 14, l: 7, c: 9, v: 200 },
  { t: Date.parse('2026-01-03'), o: 9, h: 11, l: 8, c: 9, v: 50 },
];
const colors = () => resolveCandlestickChartColors(root(), overrides);

describe('createCandlestickChartDefinition', () => {
  it('preserves matching labels and time unit', () => {
    const labels = ['A', 'B', 'C'];
    const result = createCandlestickChartDefinition({
      data: { labels, series: data },
      colors: colors(),
      timeUnit: 'month',
    });
    expect(result).toMatchObject({ type: 'candlestick', labels, timeUnit: 'month', series: data });
    expect(result.labels).not.toBe(labels);
  });

  it('derives labels from strings, numbers and dates', () => {
    expect(
      createCandlestickChartDefinition({ data: { labels: [], series: data }, colors: colors() }),
    ).toMatchObject({
      labels: ['2026-01-01', '2026-01-02T00:00:00.000Z', String(Date.parse('2026-01-03'))],
    });
    expect(
      createCandlestickChartDefinition({
        data: { labels: [], series: [{ ...data[0]!, t: new Date(NaN) }] },
        colors: colors(),
      }),
    ).toMatchObject({ labels: ['Invalid Date'] });
  });
});

describe('mergeCandlestickChartOptions', () => {
  it('creates defaults without options', () => {
    expect(mergeCandlestickChartOptions({})).toMatchObject({
      height: 'var(--candlestick-chart-height, 450px)',
      grid: { top: 16 },
      axisPointer: { show: true },
      tooltip: { trigger: 'axis', axisPointer: { type: 'cross', show: true } },
      xAxis: [],
      yAxis: [],
      legend: { textStyle: { fontWeight: 'normal' } },
    });
  });

  it('merges axis objects, legend, background and custom fonts', () => {
    expect(
      mergeCandlestickChartOptions(
        {
          xAxis: { axisLabel: { color: '#111' }, axisLine: { lineStyle: { color: '#222' } } },
          yAxis: {},
        },
        {
          height: 300,
          chartBackground: '#fff',
          showLegend: true,
          boldLabels: true,
          boldLegends: true,
          fontSize: { x: 12, y: 14 },
          xAxis: { axisLine: { lineStyle: { width: 2 } } },
          crosshair: false,
        },
      ),
    ).toMatchObject({
      height: 300,
      backgroundColor: '#fff',
      chartBackground: '#fff',
      grid: { top: 52 },
      legend: { show: true, textStyle: { fontWeight: 'bold' } },
      tooltip: { axisPointer: { show: false, type: 'none' } },
      xAxis: [
        {
          axisLabel: { color: '#111', fontWeight: 'bold', fontSize: 12 },
          axisLine: { lineStyle: { color: '#222', width: 2 } },
        },
      ],
      yAxis: [{ axisLabel: { fontSize: 14 } }],
    });
    expect(
      mergeCandlestickChartOptions({}, { chartBackground: 'var(--custom)' }),
    ).not.toHaveProperty('backgroundColor');
    expect(
      mergeCandlestickChartOptions({}, { chartBackground: '#fff', backgroundColor: '#000' }),
    ).toHaveProperty('backgroundColor', '#000');
  });

  it('merges separate price and volume grids including additional grids', () => {
    expect(
      mergeCandlestickChartOptions({ xAxis: [{}, {}], yAxis: [{}, {}] }, { grid: [{}, {}, {}] }),
    ).toMatchObject({
      grid: [
        { ...CANDLESTICK_CHART_CONFIG.priceGrid, containLabel: true },
        { ...CANDLESTICK_CHART_CONFIG.volumeGrid, containLabel: true },
        { containLabel: true },
      ],
      xAxis: [
        {},
        { gridIndex: 1, axisLabel: { show: true }, axisPointer: { label: { show: true } } },
      ],
      yAxis: [{}, { gridIndex: 1, max: 'dataMax' }],
    });
    expect(mergeCandlestickChartOptions({}, { grid: [{}] })).toMatchObject({
      grid: [{ top: 16, containLabel: true }],
    });
  });

  it('merges custom axis arrays and handles absent entries', () => {
    const sparse = [{}, {}, {}];
    Reflect.deleteProperty(sparse, '1');
    expect(mergeCandlestickChartOptions({}, { xAxis: sparse })).toHaveProperty('xAxis.length', 2);
  });

  it.each(['item', 'axis', 'none'] as const)('preserves tooltip trigger %s', (trigger) => {
    expect(mergeCandlestickChartOptions({}, { tooltip: { trigger } })).toMatchObject({
      tooltip: { trigger },
    });
  });

  it('uses native crosshair overrides', () => {
    expect(mergeCandlestickChartOptions({}, { axisPointer: { show: false } })).toMatchObject({
      axisPointer: { show: false },
    });
    expect(
      mergeCandlestickChartOptions({}, { tooltip: { axisPointer: { show: false } } }),
    ).toMatchObject({ axisPointer: { show: false } });
    expect(
      mergeCandlestickChartOptions({}, { tooltip: { axisPointer: { type: 'none' } } }),
    ).toMatchObject({ axisPointer: { show: false } });
    expect(
      mergeCandlestickChartOptions(
        {},
        { crosshair: true, tooltip: { axisPointer: { type: 'line' } } },
      ),
    ).toMatchObject({ tooltip: { axisPointer: { type: 'line', show: true } } });
  });

  it('uses custom or generated legend visibility', () => {
    expect(mergeCandlestickChartOptions({ legend: { show: true } })).toMatchObject({
      grid: { top: 52 },
    });
    expect(mergeCandlestickChartOptions({}, { legend: { show: true } })).toMatchObject({
      grid: { top: 52 },
    });
  });
});
