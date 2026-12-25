import { describe, expect, it, vi } from 'vitest';
import { loadChartEngine } from '@/engines/engine.runtime';
import { ENGINE_LOADERS } from '@/engines/engine.loaders';

const modules = vi.hoisted(() => ({
  chartjs: { EngineRenderer: () => null },
  echarts: { EngineRenderer: () => null },
  uplot: { EngineRenderer: () => null },
}));
vi.mock('@/engines/engine.loaders', () => ({
  ENGINE_LOADERS: {
    chartjs: vi.fn(async () => modules.chartjs),
    echarts: vi.fn(async () => modules.echarts),
    uplot: vi.fn(async () => modules.uplot),
  },
}));

describe('loadChartEngine', () => {
  it('loads each engine once and caches its promise before and after resolution', async () => {
    const engines = ['chartjs', 'echarts', 'uplot'] as const;
    const promises = engines.map((engine) => loadChartEngine(engine));
    expect(new Set(promises).size).toBe(3);
    for (const engine of engines) {
      const promise = loadChartEngine(engine);
      expect(promise).toBe(promises[engines.indexOf(engine)]);
      expect(await promise).toBe(modules[engine]);
      expect(loadChartEngine(engine)).toBe(promise);
      expect(ENGINE_LOADERS[engine]).toHaveBeenCalledTimes(1);
    }
  });
});
