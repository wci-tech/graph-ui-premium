import { describe, expect, it } from 'vitest';

import { transformGanttChartData as transform } from '@/engines/transformers/charts/timeline/GanttChart.transformer';

describe('Gantt transformer', () => {
  const config = { label: 'Tasks' };
  it('normalizes supported dates and optional colors', () => {
    const date = new Date('2026-01-01');
    expect(
      transform(
        [
          { label: 'A', start: date, end: 100, color: 'red' },
          { label: 'B', start: '2026-01-01', end: '2026-01-02', color: '' },
          { label: 'C', start: 1, end: 2 },
        ],
        config,
      ),
    ).toEqual({
      labels: ['A', 'B', 'C'],
      series: [
        {
          label: 'Tasks',
          data: [
            { label: 'A', start: date.toISOString(), end: 100, color: 'red' },
            { label: 'B', start: '2026-01-01', end: '2026-01-02' },
            { label: 'C', start: 1, end: 2 },
          ],
        },
      ],
    });
  });
  it('supports custom mappings and rejects invalid dates', () => {
    expect(
      transform('[{"name":"A","from":1,"to":2,"shade":"blue"}]', {
        ...config,
        labelKey: 'name',
        startKey: 'from',
        endKey: 'to',
        colorKey: 'shade',
      }).series[0]?.data,
    ).toEqual([{ label: 'A', start: 1, end: 2, color: 'blue' }]);
    for (const start of [null, '', 'bad', new Date(NaN), Infinity])
      expect(() => transform([{ label: 'A', start, end: 2 }], config)).toThrow(
        'Invalid Gantt chart date value.',
      );
  });
});
