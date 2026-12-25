import { describe, expect, it, vi } from 'vitest';

const { createRegistryMock } = vi.hoisted(() => ({
  createRegistryMock: vi.fn(
    (config: { eager: Record<string, unknown>; lazy: Record<string, () => Promise<unknown>> }) =>
      (key: string) =>
        config.lazy[key],
  ),
}));

vi.mock('@/registry', () => ({ createRegistry: createRegistryMock }));
vi.mock('@/components/echarts/common-effects/BounceEChartsEffect.styles', () => ({
  default: { id: 'bounce', resolve: vi.fn() },
}));
vi.mock('@/components/echarts/common-effects/WobbleEChartsEffect.styles', () => ({
  default: { id: 'wobble', resolve: vi.fn() },
}));
vi.mock('@/components/echarts/common-effects/ElasticEChartsEffect.styles', () => ({
  default: { id: 'elastic', resolve: vi.fn() },
}));
vi.mock('@/components/echarts/common-effects/ProgressiveTraceEChartsEffect.styles', () => ({
  default: { id: 'progressive-trace', resolve: vi.fn() },
}));
vi.mock('@/components/echarts/common-effects/ElasticGlideEChartsEffect.styles', () => ({
  default: { id: 'elastic-glide', resolve: vi.fn() },
}));
vi.mock('@/components/echarts/common-effects/StaggeredRevealEChartsEffect.styles', () => ({
  default: { id: 'staggered-reveal', resolve: vi.fn() },
}));

import { getComponent } from '@/components/echarts/components/candlestick-chart/engine/__registry__';

describe('CandlestickChart registry', () => {
  it('registers no eager modules', () => {
    expect(createRegistryMock).toHaveBeenCalledTimes(1);
    expect(createRegistryMock.mock.calls[0]?.[0].eager).toEqual({});
  });

  it.each([
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ] as const)('loads %s', async (key) => {
    const loader = createRegistryMock.mock.calls[0]?.[0].lazy[key];

    expect(loader).toBeTypeOf('function');
    expect(await loader?.()).toMatchObject({ id: key, resolve: expect.any(Function) });
    expect(getComponent(key)).toBe(loader);
  });
});
