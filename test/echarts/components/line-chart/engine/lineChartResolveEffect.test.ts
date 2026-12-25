import { describe, expect, it, vi } from 'vitest';
const { getComponent } = vi.hoisted(() => ({ getComponent: vi.fn() }));
vi.mock('@/components/echarts/components/line-chart/engine/__registry__', () => ({ getComponent }));
import { resolveLineChartEffect } from '@/components/echarts/components/line-chart/engine/lineChartResolveEffect';
describe('resolveLineChartEffect', () => {
  it.each([undefined, 'none'] as const)('skips %s', (effect) => {
    getComponent.mockClear();
    expect(resolveLineChartEffect(effect)).toBeUndefined();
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
    expect(resolveLineChartEffect(effect)).toBe(config);
    expect(getComponent).toHaveBeenCalledWith(effect);
    expect(resolve).toHaveBeenCalledWith();
  });
  it('returns undefined from resolver', () => {
    getComponent.mockReturnValue({ resolve: () => undefined });
    expect(resolveLineChartEffect('bounce')).toBeUndefined();
  });
  it('handles missing module', () => {
    getComponent.mockReturnValue(undefined);
    expect(() => resolveLineChartEffect('bounce')).toThrow();
  });
});
