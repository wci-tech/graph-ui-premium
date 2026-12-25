import { describe, expect, it, vi } from 'vitest';
const { registry } = vi.hoisted(() => ({
  registry: vi.fn(
    (config: { eager: Record<string, unknown>; lazy: Record<string, () => Promise<unknown>> }) =>
      (key: string) =>
        config.lazy[key],
  ),
}));
vi.mock('@/registry', () => ({ createRegistry: registry }));
vi.mock('@/components/echarts/common-effects/BounceEChartsEffect.styles', () => ({
  default: { id: 'bounce' },
}));
vi.mock('@/components/echarts/common-effects/WobbleEChartsEffect.styles', () => ({
  default: { id: 'wobble' },
}));
vi.mock('@/components/echarts/common-effects/ElasticEChartsEffect.styles', () => ({
  default: { id: 'elastic' },
}));
vi.mock('@/components/echarts/common-effects/ProgressiveTraceEChartsEffect.styles', () => ({
  default: { id: 'progressive-trace' },
}));
vi.mock('@/components/echarts/common-effects/ElasticGlideEChartsEffect.styles', () => ({
  default: { id: 'elastic-glide' },
}));
vi.mock('@/components/echarts/common-effects/StaggeredRevealEChartsEffect.styles', () => ({
  default: { id: 'staggered-reveal' },
}));
import { getComponent } from '@/components/echarts/components/stacked-area-chart/engine/__registry__';
describe('StackedAreaChart registry', () => {
  it('has no eager variants', () => {
    expect(registry.mock.calls[0]?.[0].eager).toEqual({});
  });
  it.each([
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ] as const)('loads %s', async (key) => {
    const loader = registry.mock.calls[0]?.[0].lazy[key];
    expect(loader).toBeTypeOf('function');
    expect(await loader?.()).toEqual({ id: key });
    expect(getComponent(key)).toBe(loader);
  });
});
