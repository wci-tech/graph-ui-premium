import { expect, it, vi } from 'vitest';
const { register } = vi.hoisted(() => ({ register: vi.fn() }));
vi.mock('chart.js/auto', () => ({ Chart: { register } }));
vi.mock('chartjs-chart-graph', () => ({ EdgeLine: {}, ForceDirectedGraphController: {} }));
import { registerNetworkGraphChart } from '@/components/chartjs/components/network-graph/engine/registerNetworkGraphChart';
it('registers only once', () => {
  registerNetworkGraphChart();
  registerNetworkGraphChart();
  expect(register).toHaveBeenCalledTimes(1);
});
