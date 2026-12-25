import { describe, expect, it, vi } from 'vitest';
import { resolveLineChartEffect } from '@/components/uplot/components/line-chart/engine/lineChartResolveEffect';
const { getComponent } = vi.hoisted(() => ({ getComponent: vi.fn() }));
vi.mock('@/components/uplot/components/line-chart/engine/__registry__', () => ({ getComponent }));
describe('resolveLineChartEffect', () => {
  it.each([undefined, 'none'] as const)('skips %s', (effect) => {
    getComponent.mockClear();
    expect(resolveLineChartEffect(effect, {})).toBeUndefined();
    expect(getComponent).not.toHaveBeenCalled();
  });
  it('resolves fade-in', () => {
    const config = { options: {} };
    const resolve = vi.fn(() => config);
    getComponent.mockReturnValue({ resolve });
    expect(resolveLineChartEffect('fade-in', { effect: 'none' })).toBe(config);
    expect(getComponent).toHaveBeenCalledWith('fade-in');
    expect(resolve).toHaveBeenCalledWith({ effect: 'fade-in' });
  });
  it('handles missing modules', () => {
    getComponent.mockReturnValue(undefined);
    expect(resolveLineChartEffect('fade-in', {})).toBeUndefined();
  });
});
