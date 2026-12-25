import { expect, it, vi } from 'vitest';
const { capture } = vi.hoisted(() => ({ capture: vi.fn() }));
vi.mock('@/registry', () => ({ createRegistry: capture }));
import '@/components/echarts/components/sunburst-chart/engine/__registry__';
it('registers and loads all six effects', async () => {
  const config = capture.mock.calls[0]?.[0] as {
    eager: object;
    lazy: Record<string, () => Promise<unknown>>;
  };
  expect(config.eager).toEqual({});
  expect(Object.keys(config.lazy)).toEqual([
    'bounce',
    'wobble',
    'elastic',
    'progressive-trace',
    'elastic-glide',
    'staggered-reveal',
  ]);
  for (const loader of Object.values(config.lazy)) expect(await loader()).toBeDefined();
});
