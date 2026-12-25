import { expect, it, vi } from 'vitest';

import { getComponent } from '@/components/echarts/components/sunburst-chart/engine/__registry__';
import { resolveSunburstChartEffect } from '@/components/echarts/components/sunburst-chart/engine/sunburstChartResolveEffect';

vi.mock('@/components/echarts/components/sunburst-chart/engine/__registry__', () => ({
  getComponent: vi.fn(),
}));

it('resolves effects and handles missing modules', () => {
  expect(resolveSunburstChartEffect(undefined)).toBeUndefined();
  expect(resolveSunburstChartEffect('none')).toBeUndefined();

  vi.mocked(getComponent).mockReturnValue(undefined as unknown as ReturnType<typeof getComponent>);

  expect(resolveSunburstChartEffect('bounce')).toBeUndefined();

  const resolve = vi.fn(() => ({}));

  vi.mocked(getComponent).mockReturnValue({ resolve } as unknown as ReturnType<
    typeof getComponent
  >);

  expect(resolveSunburstChartEffect('bounce')).toEqual({});
  expect(resolve).toHaveBeenCalledOnce();
});
