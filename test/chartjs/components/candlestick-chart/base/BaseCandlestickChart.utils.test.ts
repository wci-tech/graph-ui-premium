import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { CANDLESTICK_CHART_CONFIG } from '@/components/chartjs/components/candlestick-chart/base/BaseCandlestickChart.constants';
import {
  resolveCandlestickChartColors,
  createCandlestickChartData,
  createCandlestickChartOptions,
} from '@/components/chartjs/components/candlestick-chart/base/BaseCandlestickChart.utils';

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

describe('createCandlestickChartData', () => {
  it('normalizes OHLC timestamps and volume directions', () => {
    const result = createCandlestickChartData({ data, colors: colors() });
    expect(result.datasets).toHaveLength(2);
    expect(result.datasets?.[0]).toMatchObject({
      type: 'bar',
      label: 'Volume',
      yAxisID: 'volume',
      data: [
        { x: Date.parse('2026-01-01'), y: 100 },
        { x: Date.parse('2026-01-02'), y: 200 },
        { x: Date.parse('2026-01-03'), y: 50 },
      ],
      backgroundColor: ['#00ff00', '#990000', '#888888'],
    });
    expect(result.datasets?.[1]).toMatchObject({
      type: 'candlestick',
      label: 'OHLC',
      yAxisID: 'y',
      data: [
        { x: Date.parse('2026-01-01'), o: 10, h: 15, l: 8, c: 12 },
        { x: Date.parse('2026-01-02'), o: 12, h: 14, l: 7, c: 9 },
        { x: Date.parse('2026-01-03'), o: 9, h: 11, l: 8, c: 9 },
      ],
      color: { up: '#abcdef', down: '#ff0000', unchanged: '#888888' },
    });
  });
});

describe('createCandlestickChartOptions', () => {
  it('creates defaults and volume scale', () => {
    expect(createCandlestickChartOptions({ data, colors: colors() })).toMatchObject({
      height: 'var(--candlestick-chart-height, 450px)',
      parsing: false,
      scales: {
        x: { type: 'time', time: { unit: 'day' } },
        y: { position: 'right' },
        volume: { max: 800 },
      },
      plugins: {
        candlestickCrosshair: { enabled: true },
        legend: { display: false },
        datalabels: { display: false },
      },
    });
    expect(createCandlestickChartOptions({ data: [], colors: colors() })).toMatchObject({
      scales: { volume: { max: CANDLESTICK_CHART_CONFIG.volumeScaleMultiplier } },
    });
    expect(
      createCandlestickChartOptions({ data: [{ ...data[0]!, v: 0 }], colors: colors() }),
    ).toMatchObject({ scales: { volume: { max: 4 } } });
  });

  it('maps custom labels and preserves unrecognized tick values', () => {
    const result = createCandlestickChartOptions({
      data,
      labels: ['A', 'B', 'C'],
      colors: colors(),
    });
    const callback = (
      result['scales'] as unknown as {
        x: { ticks: { callback: (value: number | string) => unknown } };
      }
    ).x.ticks.callback;
    expect(callback(Date.parse('2026-01-01'))).toBe('A');
    expect(callback(Date.parse('2026-01-02'))).toBe('B');
    expect(callback(100)).toBe(100);
  });

  it('does not map matching date labels or mismatched lengths', () => {
    const labels = data.map((point) =>
      point.t instanceof Date ? point.t.toJSON() : String(point.t),
    );
    const result = createCandlestickChartOptions({ data, labels, colors: colors() });
    expect(result).not.toHaveProperty('scales.x.ticks.callback');
    expect(
      createCandlestickChartOptions({ data, labels: ['one'], colors: colors() }),
    ).not.toHaveProperty('scales.x.ticks.callback');
  });

  it('merges custom options, fonts and crosshair', () => {
    expect(
      createCandlestickChartOptions({
        data,
        colors: colors(),
        options: {
          height: 360,
          timeUnit: 'month',
          crosshair: false,
          boldLabels: true,
          boldLegends: true,
          showLegend: true,
          fontSize: { x: 12, y: 14 },
          scales: { y: { position: 'left' }, volume: { max: 500 } },
        },
      }),
    ).toMatchObject({
      height: 360,
      scales: {
        x: { time: { unit: 'month' }, ticks: { font: { size: 12, weight: 'bold' } } },
        y: { position: 'left', ticks: { font: { size: 14, weight: 'bold' } } },
        volume: { max: 500 },
      },
      plugins: {
        candlestickCrosshair: { enabled: false },
        legend: { display: true, labels: { font: { weight: 'bold' } } },
      },
    });
  });

  it('supports disabled plugins and scriptable fonts', () => {
    const font = vi.fn(() => ({ size: 12 }));
    const options = {
      scales: { x: { ticks: { font } }, y: { ticks: { font } } },
      plugins: { candlestickCrosshair: false, legend: false, tooltip: false, datalabels: false },
    };
    expect(
      createCandlestickChartOptions({
        data,
        colors: colors(),
        options: options as unknown as NonNullable<
          Parameters<typeof createCandlestickChartOptions>[0]['options']
        >,
      }),
    ).toMatchObject(options);
    expect(
      createCandlestickChartOptions({
        data,
        colors: colors(),
        options: {
          plugins: {
            candlestickCrosshair: { enabled: false },
            legend: { display: true, labels: { font } },
          },
        },
      }),
    ).toMatchObject({
      plugins: {
        candlestickCrosshair: { enabled: false },
        legend: { display: true, labels: { font } },
      },
    });
  });
});
