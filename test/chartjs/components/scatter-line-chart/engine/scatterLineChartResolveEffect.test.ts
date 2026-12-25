import { expect, it, vi } from 'vitest';
const { getComponent } = vi.hoisted(() => ({ getComponent: vi.fn() }));
vi.mock('@/components/chartjs/components/scatter-line-chart/engine/__registry__', () => ({
  getComponent,
}));
import { resolveScatterLineChartEffect } from '@/components/chartjs/components/scatter-line-chart/engine/scatterLineChartResolveEffect';
it('skips absent and none effects', () => {
  expect(resolveScatterLineChartEffect(undefined)).toBeUndefined();
  expect(resolveScatterLineChartEffect('none')).toBeUndefined();
});
it('resolves registered and missing effects', () => {
  const config = { options: {} };
  getComponent.mockReturnValue({ resolve: () => config });
  expect(resolveScatterLineChartEffect('bounce')).toBe(config);
  getComponent.mockReturnValue(undefined);
  expect(resolveScatterLineChartEffect('bounce')).toBeUndefined();
});
