import { describe, expect, it } from 'vitest';

import { getCandlestickConfig } from '@/components/echarts/components/candlestick-chart/candlestick.config';
import type { CandlestickChartPoint } from '@/components/echarts/components/candlestick-chart/CandlestickChart.types';

type Definition = Parameters<typeof getCandlestickConfig>[0];
const colors = {
  up: '#00ff00',
  down: '#ff0000',
  unchanged: '#888888',
  volumeUp: '#00aa00',
  volumeDown: '#aa0000',
  axisText: '#111',
  axisLine: '#222',
  grid: '#333',
  crosshair: '#444',
  crosshairLabelBackground: '#555',
  crosshairLabelText: '#666',
  tooltipBackground: '#777',
  tooltipText: '#888',
  tooltipBorder: '#999',
};
const point = { o: 10, h: 15, l: 8, c: 12, v: 100 };
const series: CandlestickChartPoint[] = [
  { ...point, t: new Date(2026, 0, 1) },
  { ...point, t: new Date(2026, 0, 2), c: 9, v: 200 },
  { ...point, t: new Date(2026, 3, 1), c: 10, v: 0 },
];
const labels = series.map(({ t }) => (t instanceof Date ? String(t.toJSON()) : String(t)));
const definition = (overrides: Record<string, unknown> = {}): Definition =>
  ({
    type: 'candlestick',
    labels,
    series,
    candlestickChartColors: colors,
    ...overrides,
  }) as unknown as Definition;
const formatter = (result: ReturnType<typeof getCandlestickConfig>) =>
  (
    result['xAxis'] as unknown as Array<{
      axisLabel: { formatter: (value: string, index: number) => string };
    }>
  )[0]?.axisLabel.formatter;

describe('getCandlestickConfig', () => {
  it('returns empty options without colors or data', () => {
    expect(getCandlestickConfig(definition({ candlestickChartColors: undefined }))).toEqual({});
    expect(getCandlestickConfig(definition({ series: [] }))).toEqual({});
  });

  it('creates OHLC, volume and axes', () => {
    expect(getCandlestickConfig(definition())).toMatchObject({
      series: [
        {
          type: 'candlestick',
          data: [
            [10, 12, 8, 15],
            [10, 9, 8, 15],
            [10, 10, 8, 15],
          ],
        },
        {
          type: 'bar',
          data: [
            { value: 100, itemStyle: { color: '#00aa00' } },
            { value: 200, itemStyle: { color: '#aa0000' } },
            { value: 0, itemStyle: { color: '#888888' } },
          ],
        },
      ],
      yAxis: [{}, { max: 800 }],
    });
    expect(
      getCandlestickConfig(definition({ series: [{ ...point, t: '2026-01-01', v: 0 }] })),
    ).toMatchObject({ yAxis: [{}, { max: 4 }] });
  });

  it.each(['day', 'week', 'month', 'quarter', 'year'] as const)('formats %s labels', (timeUnit) => {
    const format = formatter(getCandlestickConfig(definition({ timeUnit })));
    expect(format?.(labels[0]!, 0)).not.toBe('');
    expect(format?.(labels[1]!, 1)).toBe(
      timeUnit === 'day'
        ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(
            new Date(2026, 0, 2),
          )
        : '',
    );
    expect(format?.('fallback', 20)).toBe('fallback');
    if (timeUnit === 'quarter') expect(format?.(labels[0]!, 0)).toBe('Q1 2026');
  });

  it('keeps custom, invalid and unmatched labels', () => {
    const format = formatter(
      getCandlestickConfig(
        definition({
          labels: ['Custom', 'invalid', 'Extra'],
          series: [
            { ...point, t: '2026-01-01' },
            { ...point, t: 'invalid' },
          ],
        }),
      ),
    );
    expect(format?.('', 0)).toBe('Custom');
    expect(format?.('', 1)).toBe('invalid');
    expect(format?.('', 2)).toBe('Extra');
  });
});
