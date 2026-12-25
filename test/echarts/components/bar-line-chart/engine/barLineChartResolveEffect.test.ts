import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getComponent } from '@/components/echarts/components/bar-line-chart/engine/__registry__';
import { resolveBarLineChartEffect } from '@/components/echarts/components/bar-line-chart/engine/barLineChartResolveEffect';

vi.mock('@/components/echarts/components/bar-line-chart/engine/__registry__', () => ({
  getComponent: vi.fn(),
}));

const getComponentMock = vi.mocked(getComponent);
type RegistryEntry = ReturnType<typeof getComponent>;

describe('resolveBarLineChartEffect', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it.each([undefined, 'none'] as const)('skips %s', (effect) => {
    expect(resolveBarLineChartEffect(effect)).toBeUndefined();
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

    expect(resolveBarLineChartEffect(effect)).toBe(config);
    expect(getComponentMock).toHaveBeenCalledWith(effect);
    expect(resolve).toHaveBeenCalledWith();
  });

  it('returns undefined from a module', () => {
    getComponentMock.mockReturnValue({
      resolve: vi.fn(() => undefined),
    } as unknown as RegistryEntry);
    expect(resolveBarLineChartEffect('bounce')).toBeUndefined();
  });

  it('handles an absent module', () => {
    getComponentMock.mockReturnValue(undefined as unknown as RegistryEntry);
    expect(resolveBarLineChartEffect('bounce')).toBeUndefined();
  });
});
