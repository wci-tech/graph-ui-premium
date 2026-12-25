import { expect, it, vi } from 'vitest';
const { getComponent } = vi.hoisted(() => ({ getComponent: vi.fn() }));
vi.mock('@/components/echarts/components/waterfall-chart/engine/__registry__', () => ({
  getComponent,
}));
import { resolveWaterfallChartEffect } from '@/components/echarts/components/waterfall-chart/engine/waterfallChartResolveEffect';
it('resolves registered and missing effects', () => {
  expect(resolveWaterfallChartEffect(undefined)).toBeUndefined();
  expect(resolveWaterfallChartEffect('none')).toBeUndefined();
  const resolve = vi.fn(() => ({ animation: false }));
  getComponent.mockReturnValue({ resolve });
  expect(resolveWaterfallChartEffect('bounce')).toEqual({ animation: false });
  expect(resolve).toHaveBeenCalled();
  getComponent.mockReturnValue(undefined);
  expect(resolveWaterfallChartEffect('bounce')).toBeUndefined();
});
