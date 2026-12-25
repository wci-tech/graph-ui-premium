import { describe, expect, it, vi } from 'vitest';

const { register, controller, element } = vi.hoisted(() => ({
  register: vi.fn(),
  controller: {},
  element: {},
}));
vi.mock('chart.js', () => ({ Chart: { register } }));
vi.mock('chartjs-chart-matrix', () => ({ MatrixController: controller, MatrixElement: element }));

import { registerHeatmapChart } from '@/components/chartjs/components/heatmap-chart/engine/registerHeatmapChart';

describe('registerHeatmapChart', () => {
  it('registers the matrix controller and element only once', () => {
    registerHeatmapChart();
    registerHeatmapChart();
    expect(register).toHaveBeenCalledOnce();
    expect(register).toHaveBeenCalledWith(controller, element);
  });
});
