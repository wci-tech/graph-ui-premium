import { expect, it, vi } from 'vitest';
import { resolveTreemapChartEffect } from '@/components/chartjs/components/treemap-chart/engine/treemapChartResolveEffect';
const { getComponent } = vi.hoisted(() => ({ getComponent: vi.fn() }));
vi.mock('@/components/chartjs/components/treemap-chart/engine/__registry__', () => ({
  getComponent,
}));
it('resolves effects and missing modules', () => {
  expect(resolveTreemapChartEffect(undefined)).toBeUndefined();
  expect(resolveTreemapChartEffect('none')).toBeUndefined();
  getComponent.mockReturnValue(undefined);
  expect(resolveTreemapChartEffect('bounce')).toBeUndefined();
  getComponent.mockReturnValue({ resolve: () => ({ animation: true }) });
  expect(resolveTreemapChartEffect('bounce')).toEqual({ animation: true });
});
