import { describe, expect, it, vi } from 'vitest';
const { getComponent } = vi.hoisted(() => ({ getComponent: vi.fn() }));
vi.mock('@/components/chartjs/components/stacked-bar-chart/engine/__registry__', () => ({
  getComponent,
}));
import { resolveStackedBarChartEffect } from '@/components/chartjs/components/stacked-bar-chart/engine/stackedBarChartResolveEffect';
describe('resolveStackedBarChartEffect', () => {
  it.each([undefined, 'none'] as const)('skips %s', (effect) => {
    getComponent.mockClear();
    expect(resolveStackedBarChartEffect(effect)).toBeUndefined();
    expect(getComponent).not.toHaveBeenCalled();
  });
  it.each([
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ] as const)('resolves %s', (effect) => {
    const config = { options: {} };
    const resolve = vi.fn(() => config);
    getComponent.mockReturnValue({ resolve });
    expect(resolveStackedBarChartEffect(effect)).toBe(config);
    expect(getComponent).toHaveBeenCalledWith(effect);
    expect(resolve).toHaveBeenCalledWith();
  });
  it('returns undefined from resolver', () => {
    getComponent.mockReturnValue({ resolve: () => undefined });
    expect(resolveStackedBarChartEffect('bounce')).toBeUndefined();
  });
  it('handles missing module', () => {
    getComponent.mockReturnValue(undefined);
    expect(resolveStackedBarChartEffect('bounce')).toBeUndefined();
  });
});
