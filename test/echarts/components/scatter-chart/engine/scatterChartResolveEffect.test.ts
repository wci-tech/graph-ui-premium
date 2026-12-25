import { expect, it, vi } from 'vitest';
const { getComponent } = vi.hoisted(() => ({ getComponent: vi.fn() }));
vi.mock('@/components/echarts/components/scatter-chart/engine/__registry__', () => ({
  getComponent,
}));
import { resolveScatterChartEffect } from '@/components/echarts/components/scatter-chart/engine/scatterChartResolveEffect';
it('skips absent and none effects', () => {
  expect(resolveScatterChartEffect(undefined)).toBeUndefined();
  expect(resolveScatterChartEffect('none')).toBeUndefined();
});
it('resolves registered and missing effects', () => {
  const config = { options: {} };
  getComponent.mockReturnValue({ resolve: () => config });
  expect(resolveScatterChartEffect('bounce')).toBe(config);
  getComponent.mockReturnValue(undefined);
  expect(resolveScatterChartEffect('bounce')).toBeUndefined();
});
