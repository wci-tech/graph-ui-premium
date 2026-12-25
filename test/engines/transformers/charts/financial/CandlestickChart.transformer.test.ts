import { describe, expect, it } from 'vitest';

import { transformCandlestickChartData as transform } from '@/engines/transformers/charts/financial/CandlestickChart.transformer';

describe('Candlestick transformer', () => {
  const config = { label: 'Price' };
  const row = { t: '2026-01-01', o: 10, h: 15, l: 5, c: 12, v: 100 };
  it('normalizes date formats and financial values', () => {
    const date = new Date('2026-01-01');
    expect(transform([row, { ...row, t: 100 }, { ...row, t: date }], config)).toEqual({
      labels: [row.t, '100', date.toISOString()],
      series: [
        { label: 'Price', data: [row, { ...row, t: 100 }, { ...row, t: date.toISOString() }] },
      ],
    });
    expect(
      transform(
        JSON.stringify([
          { date: row.t, open: '10', high: '15', low: '5', close: '12', volume: '100' },
        ]),
        {
          ...config,
          dateKey: 'date',
          openKey: 'open',
          highKey: 'high',
          lowKey: 'low',
          closeKey: 'close',
          volumeKey: 'volume',
        },
      ).series[0]?.data,
    ).toEqual([row]);
  });
  it('rejects invalid dates and financial values', () => {
    for (const t of [null, '', new Date(NaN), Infinity])
      expect(() => transform([{ ...row, t }], config)).toThrow(
        'Invalid candlestick date at index 0.',
      );
    for (const key of ['o', 'h', 'l', 'c', 'v'])
      expect(() => transform([{ ...row, [key]: 'bad' }], config)).toThrow(
        `Invalid candlestick value for "${key}" at index 0.`,
      );
  });
});
