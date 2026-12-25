import { describe, expect, it, vi } from 'vitest';
const { register, controller, element } = vi.hoisted(() => ({
  register: vi.fn(),
  controller: {},
  element: {},
}));
vi.mock('chart.js/auto', () => ({ Chart: { register } }));
vi.mock('chartjs-chart-funnel', () => ({
  FunnelController: controller,
  TrapezoidElement: element,
}));
import { registerFunnelChart } from '@/components/chartjs/components/funnel-chart/engine/registerFunnelChart';

describe('registerFunnelChart', () => {
  it('registers the controller and element just once', () => {
    registerFunnelChart();
    registerFunnelChart();
    expect(register).toHaveBeenCalledTimes(1);
    expect(register).toHaveBeenCalledWith(controller, element);
  });
});
