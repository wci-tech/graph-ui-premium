import { describe, expect, it, vi } from 'vitest';
const { getComponent } = vi.hoisted(() => ({ getComponent: vi.fn() }));
vi.mock('@/components/echarts/components/network-graph/engine/__registry__', () => ({
  getComponent,
}));
import { resolveNetworkGraphEffect } from '@/components/echarts/components/network-graph/engine/networkGraphResolveEffect';
describe('resolveNetworkGraphEffect', () => {
  it.each([undefined, 'none'] as const)('skips %s', (effect) => {
    getComponent.mockClear();
    expect(resolveNetworkGraphEffect(effect)).toBeUndefined();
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
    expect(resolveNetworkGraphEffect(effect)).toBe(config);
    expect(getComponent).toHaveBeenCalledWith(effect);
    expect(resolve).toHaveBeenCalledWith();
  });
  it('returns undefined from resolver', () => {
    getComponent.mockReturnValue({ resolve: () => undefined });
    expect(resolveNetworkGraphEffect('bounce')).toBeUndefined();
  });
  it('handles missing module', () => {
    getComponent.mockReturnValue(undefined);

    expect(resolveNetworkGraphEffect('bounce')).toBeUndefined();
    expect(getComponent).toHaveBeenCalledWith('bounce');
  });
});
