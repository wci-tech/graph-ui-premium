import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getComponent } from '@/components/chartjs/components/gantt-chart/engine/__registry__';
import { resolveGanttChartEffect } from '@/components/chartjs/components/gantt-chart/engine/ganttChartResolveEffect';

vi.mock('@/components/chartjs/components/gantt-chart/engine/__registry__', () => ({
  getComponent: vi.fn(),
}));

const getComponentMock = vi.mocked(getComponent);
type RegistryEntry = ReturnType<typeof getComponent>;

describe('resolveGanttChartEffect', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it.each([undefined, 'none'] as const)('skips %s', (effect) => {
    expect(resolveGanttChartEffect(effect)).toBeUndefined();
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

    expect(resolveGanttChartEffect(effect)).toBe(config);
    expect(getComponentMock).toHaveBeenCalledWith(effect);
    expect(resolve).toHaveBeenCalledWith();
  });

  it('handles an absent module', () => {
    getComponentMock.mockReturnValue(undefined as unknown as RegistryEntry);
    expect(resolveGanttChartEffect('bounce')).toBeUndefined();
  });

  it('returns undefined from a module', () => {
    getComponentMock.mockReturnValue({
      resolve: vi.fn(() => undefined),
    } as unknown as RegistryEntry);
    expect(resolveGanttChartEffect('bounce')).toBeUndefined();
  });

  it('propagates a module error', () => {
    const error = new Error('Effect failed');
    getComponentMock.mockReturnValue({
      resolve: vi.fn(() => {
        throw error;
      }),
    } as unknown as RegistryEntry);
    expect(() => resolveGanttChartEffect('bounce')).toThrow(error);
  });
});
