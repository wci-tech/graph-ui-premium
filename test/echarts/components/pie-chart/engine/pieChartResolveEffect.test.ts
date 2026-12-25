import { expect, it, vi } from 'vitest';
const { getComponent } = vi.hoisted(() => ({ getComponent: vi.fn() }));
vi.mock('@/components/echarts/components/pie-chart/engine/__registry__', () => ({ getComponent }));
import { resolvePieChartEffect } from '@/components/echarts/components/pie-chart/engine/pieChartResolveEffect';
it('skips absent and none effects', () => {
  expect(resolvePieChartEffect(undefined)).toBeUndefined();
  expect(resolvePieChartEffect('none')).toBeUndefined();
});
it('resolves registered and missing effects', () => {
  const config = { options: {} };
  getComponent.mockReturnValue({ resolve: () => config });
  expect(resolvePieChartEffect('bounce')).toBe(config);
  getComponent.mockReturnValue(undefined);
  expect(resolvePieChartEffect('bounce')).toBeUndefined();
});
