import { expect, it, vi } from 'vitest';
import { registerFunnelChart } from '@/components/chartjs/components/funnel-chart/engine/registerFunnelChart';
const { register } = vi.hoisted(() => ({ register: vi.fn() }));
vi.mock('chart.js/auto', () => ({ Chart: { register } }));
vi.mock('chartjs-chart-funnel', () => ({ FunnelController: class {}, TrapezoidElement: class {} }));
it('registers only once', () => {
  registerFunnelChart();
  registerFunnelChart();
  expect(register).toHaveBeenCalledTimes(1);
});
