import { describe, expect, it, vi } from 'vitest';

const { createRegistryMock } = vi.hoisted(() => ({
  createRegistryMock: vi.fn(
    (config: { eager: Record<string, unknown>; lazy: Record<string, () => Promise<unknown>> }) =>
      (key: string) =>
        config.lazy[key],
  ),
}));

vi.mock('@/registry', () => ({ createRegistry: createRegistryMock }));
vi.mock('@/components/chartjs/common-effects/BounceChartJSEffect.styles', () => ({
  default: { id: 'bounce', resolve: vi.fn() },
}));
vi.mock('@/components/chartjs/common-effects/WobbleChartJSEffect.styles', () => ({
  default: { id: 'wobble', resolve: vi.fn() },
}));
vi.mock('@/components/chartjs/common-effects/ElasticChartJSEffect.styles', () => ({
  default: { id: 'elastic', resolve: vi.fn() },
}));
vi.mock('@/components/chartjs/common-effects/ProgressiveTraceChartJSEffect.styles', () => ({
  default: { id: 'progressive-trace', resolve: vi.fn() },
}));
vi.mock('@/components/chartjs/common-effects/ElasticGlideChartJSEffect.styles', () => ({
  default: { id: 'elastic-glide', resolve: vi.fn() },
}));
vi.mock('@/components/chartjs/common-effects/StaggeredRevealChartJSEffect.styles', () => ({
  default: { id: 'staggered-reveal', resolve: vi.fn() },
}));

import { getComponent } from '@/components/chartjs/components/candlestick-chart/engine/__registry__';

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
