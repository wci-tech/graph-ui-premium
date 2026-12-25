import { describe, expect, it, vi } from 'vitest';

const { register, time, category, linear, bar } = vi.hoisted(() => ({
  register: vi.fn(),
  time: {},
  category: {},
  linear: {},
  bar: {},
}));
vi.mock('chart.js', () => ({
  TimeScale: time,
  CategoryScale: category,
  LinearScale: linear,
  BarElement: bar,
}));
vi.mock('chart.js/auto', () => ({ Chart: { register } }));
vi.mock('chartjs-adapter-date-fns', () => ({}));

import { registerGanttChart } from '@/components/chartjs/components/gantt-chart/engine/registerGanttChart';

describe('registerGanttChart', () => {
  it('registers scales and bar element only once', () => {
    registerGanttChart();
    registerGanttChart();
    expect(register).toHaveBeenCalledOnce();
    expect(register).toHaveBeenCalledWith(time, category, linear, bar);
  });
});
