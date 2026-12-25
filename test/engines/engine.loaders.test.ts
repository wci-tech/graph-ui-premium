import { describe, expect, it, vi } from 'vitest';
import { ENGINE_LOADERS } from '@/engines/engine.loaders';

const renderers = vi.hoisted(() => ({
  chartjs: vi.fn(() => null),
  echarts: vi.fn(() => null),
  uplot: vi.fn(() => null),
}));
vi.mock('@/components/chartjs/engine-layer/ChartJSEngine.module', () => ({
  EngineRenderer: renderers.chartjs,
}));
vi.mock('@/components/echarts/engine-layer/EChartsEngine.module', () => ({
  EngineRenderer: renderers.echarts,
}));
vi.mock('@/components/uplot/engineLayer/UPlotEngine.module', () => ({
  EngineRenderer: renderers.uplot,
}));

describe('ENGINE_LOADERS', () => {
  it.each(['chartjs', 'echarts', 'uplot'] as const)('loads the %s renderer', async (engine) => {
    const module = await ENGINE_LOADERS[engine]();
    expect(module.EngineRenderer).toBe(renderers[engine]);
  });
});
