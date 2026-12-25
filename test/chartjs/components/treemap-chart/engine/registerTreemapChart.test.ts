import { expect, it, vi } from 'vitest';
import { registerTreemapChart } from '@/components/chartjs/components/treemap-chart/engine/registerTreemapChart';
const { register } = vi.hoisted(() => ({ register: vi.fn() }));
vi.mock('chart.js/auto', () => ({ default: { register } }));
vi.mock('chartjs-chart-treemap', () => ({ TreemapController: class {}, TreemapElement: class {} }));
it('registers only once', () => {
  registerTreemapChart();
  registerTreemapChart();
  expect(register).toHaveBeenCalledTimes(1);
});
