import { describe, expect, it } from 'vitest';
import { getGanttConfig } from '@/components/echarts/components/gantt-chart/gantt.config';
import type { GanttChartDefinition } from '@/components/echarts/components/gantt-chart/base/BaseGanttChart.utils';

const day = 86400000;
const start = Date.parse('2026-01-01T00:00:00Z');
const definition: GanttChartDefinition = {
  type: 'gantt',
  data: [
    { label: 'A & <B>', start: new Date(start), end: start + day, color: 'red' },
    {
      label: 'Build',
      start: '2026-01-02T00:00:00Z',
      end: new Date(start + 2 * day),
      color: 'blue',
    },
  ],
  ganttChartColors: {
    series: ['red', 'blue'],
    axisText: '#111',
    axisLine: '#222',
    grid: '#333',
    tooltipBackground: '#444',
    tooltipText: '#555',
    tooltipBorder: '#666',
  },
};
const config = (value: GanttChartDefinition) =>
  getGanttConfig(value as unknown as Parameters<typeof getGanttConfig>[0]);
type Axis = { axisLabel: { formatter: (value: number) => string } };
type Series = { itemStyle: { color: (params: { dataIndex: number }) => string | undefined } };

describe('getGanttConfig', () => {
  it('rejects missing colors or an empty palette', () => {
    expect(
      getGanttConfig({ type: 'gantt', data: [] } as unknown as Parameters<
        typeof getGanttConfig
      >[0]),
    ).toEqual({});
    expect(
      config({ ...definition, ganttChartColors: { ...definition.ganttChartColors, series: [] } }),
    ).toEqual({});
  });
  it('builds placeholder and duration series, bounds, and escaped tooltip', () => {
    const result = config(definition);
    expect(result).toMatchObject({
      xAxis: {
        min: start - 2 * day * 0.05,
        max: start + 2 * day * 1.05,
        minInterval: day,
        axisLabel: { fontWeight: 'normal' },
      },
      yAxis: { data: ['A & <B>', 'Build'], inverse: true, axisLabel: { fontWeight: 'normal' } },
      series: [
        { id: 'gantt-placeholder', data: [start, start + day] },
        { id: 'gantt-duration', data: [day, day] },
      ],
    });
    const tooltip = result.tooltip as unknown as { formatter: (value: unknown) => string };
    const expected = `A &amp; &lt;B&gt;<br />Duration: ${new Date(start).toLocaleDateString()} - ${new Date(start + day).toLocaleDateString()}`;
    expect(tooltip.formatter({ dataIndex: 0 })).toBe(expected);
    expect(tooltip.formatter([{ dataIndex: 0 }])).toBe(expected);
    expect(tooltip.formatter([])).toBe('');
    expect(tooltip.formatter(null)).toBe('');
    expect(tooltip.formatter({ dataIndex: 99 })).toBe('');
    const duration = (result.series as unknown as Series[])?.[1];
    expect(duration?.itemStyle.color({ dataIndex: 0 })).toBe('red');
    expect(duration?.itemStyle.color({ dataIndex: 99 })).toBeUndefined();
  });
  it.each([
    ['day', 1],
    ['week', 7],
    ['month', 28],
  ] as const)('formats %s axis ticks', (timeUnit, days) => {
    const result = config({ ...definition, ganttChartOptions: { timeUnit, boldLabels: true } });
    expect(result).toMatchObject({
      xAxis: { minInterval: days * day, axisLabel: { fontWeight: 'bold' } },
      yAxis: { axisLabel: { fontWeight: 'bold' } },
    });
    const axis = result.xAxis as unknown as Axis;
    const expected = new Date(start).toLocaleDateString(
      [],
      timeUnit === 'month'
        ? { month: 'short', year: 'numeric' }
        : { month: 'short', day: 'numeric' },
    );
    expect(axis.axisLabel.formatter(start)).toBe(expected);
  });
  it('handles empty tasks and single-timestamp bounds', () => {
    const empty = config({ ...definition, data: [] });
    expect(empty.xAxis).not.toHaveProperty('min');
    expect(empty.xAxis).not.toHaveProperty('max');
    expect(
      config({ ...definition, data: [{ label: 'Milestone', start, end: start, color: 'red' }] }),
    ).toMatchObject({ xAxis: { min: start - day, max: start + day } });
  });
});
