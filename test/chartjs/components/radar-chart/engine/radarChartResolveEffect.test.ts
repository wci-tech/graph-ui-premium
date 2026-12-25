import { expect, it, vi } from 'vitest';
const { getComponent } = vi.hoisted(() => ({ getComponent: vi.fn() }));
vi.mock('@/components/chartjs/components/radar-chart/engine/__registry__', () => ({
  getComponent,
}));
import { resolveRadarChartEffect } from '@/components/chartjs/components/radar-chart/engine/radarChartResolveEffect';
it('skips absent and none effects', () => {
  expect(resolveRadarChartEffect(undefined)).toBeUndefined();
  expect(resolveRadarChartEffect('none')).toBeUndefined();
});
it('resolves registered and missing effects', () => {
  const config = { options: {} };
  getComponent.mockReturnValue({ resolve: () => config });
  expect(resolveRadarChartEffect('bounce')).toBe(config);
  getComponent.mockReturnValue(undefined);
  expect(() => resolveRadarChartEffect('bounce')).toThrow();
});
