import { expect, it, vi } from 'vitest';
import { resolveFunnelChartEffect } from '@/components/chartjs/components/funnel-chart/engine/funnelChartResolveEffect';
const { getComponent } = vi.hoisted(() => ({ getComponent: vi.fn() }));
vi.mock('@/components/chartjs/components/funnel-chart/engine/__registry__', () => ({
  getComponent,
}));
it('resolves effects and missing modules', () => {
  expect(resolveFunnelChartEffect(undefined)).toBeUndefined();
  expect(resolveFunnelChartEffect('none')).toBeUndefined();
  getComponent.mockReturnValue(undefined);
  expect(resolveFunnelChartEffect('bounce')).toBeUndefined();
  getComponent.mockReturnValue({ resolve: () => ({ animation: true }) });
  expect(resolveFunnelChartEffect('bounce')).toEqual({ animation: true });
});
