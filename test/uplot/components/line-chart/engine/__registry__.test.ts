import { expect, it, vi } from 'vitest';
import { getComponent } from '@/components/uplot/components/line-chart/engine/__registry__';
const { registry } = vi.hoisted(() => ({
  registry: vi.fn(
    (config: { eager: Record<string, unknown>; lazy: Record<string, () => Promise<unknown>> }) =>
      (key: string) =>
        config.lazy[key],
  ),
}));
vi.mock('@/registry', () => ({ createRegistry: registry }));
vi.mock('@/components/uplot/components/line-chart/effects/FadeInLineChart.styles', () => ({
  default: { id: 'fade-in' },
}));
it('registers and loads fade-in', async () => {
  const config = registry.mock.calls[0]?.[0];
  expect(config?.eager).toEqual({});
  const loader = config?.lazy['fade-in'];
  expect(loader).toBeTypeOf('function');
  expect(await loader?.()).toEqual({ id: 'fade-in' });
  expect(getComponent('fade-in')).toBe(loader);
});
