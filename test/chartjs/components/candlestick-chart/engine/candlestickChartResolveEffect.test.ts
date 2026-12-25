import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getComponent } from '@/components/chartjs/components/candlestick-chart/engine/__registry__';
import { resolveCandlestickChartEffect } from '@/components/chartjs/components/candlestick-chart/engine/candlestickChartResolveEffect';

vi.mock('@/components/chartjs/components/candlestick-chart/engine/__registry__', () => ({
  getComponent: vi.fn(),
}));

const getComponentMock = vi.mocked(getComponent);
type RegistryEntry = ReturnType<typeof getComponent>;

describe('resolveCandlestickChartEffect', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it.each([undefined, 'none'] as const)('skips %s', (effect) => {
    expect(resolveCandlestickChartEffect(effect)).toBeUndefined();
    expect(getComponentMock).not.toHaveBeenCalled();
  });

  it.each([
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ] as const)('resolves %s', (effect) => {
    const config = { options: { animation: { duration: 500 } } };
    const resolve = vi.fn(() => config);
    getComponentMock.mockReturnValue({ resolve } as unknown as RegistryEntry);

    expect(resolveCandlestickChartEffect(effect)).toBe(config);
    expect(getComponentMock).toHaveBeenCalledWith(effect);
    expect(resolve).toHaveBeenCalledWith();
  });

  it('returns undefined from a module', () => {
    getComponentMock.mockReturnValue({
      resolve: vi.fn(() => undefined),
    } as unknown as RegistryEntry);
    expect(resolveCandlestickChartEffect('bounce')).toBeUndefined();
  });

  it('handles a module without resolve', () => {
    getComponentMock.mockReturnValue({} as RegistryEntry);
    expect(resolveCandlestickChartEffect('bounce')).toBeUndefined();
  });

  it('handles an absent module', () => {
    getComponentMock.mockReturnValue(undefined as unknown as RegistryEntry);
    expect(resolveCandlestickChartEffect('bounce')).toBeUndefined();
  });

  it('propagates a module error', () => {
    const error = new Error('Effect failed');
    getComponentMock.mockReturnValue({
      resolve: vi.fn(() => {
        throw error;
      }),
    } as unknown as RegistryEntry);
    expect(() => resolveCandlestickChartEffect('bounce')).toThrow(error);
  });
});
