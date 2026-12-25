import { describe, expect, it } from 'vitest';
import { CHART_ENGINE_ALIASES, resolveEngineAlias } from '@/engines/engine.aliases';

describe('engine aliases', () => {
  it('defines and resolves all explicit aliases', () => {
    expect(CHART_ENGINE_ALIASES).toEqual({
      'chart-1': 'chartjs',
      'chart-2': 'echarts',
      'chart-3': 'uplot',
    });
    expect(resolveEngineAlias('chart-1')).toBe('chartjs');
    expect(resolveEngineAlias('chart-2')).toBe('echarts');
    expect(resolveEngineAlias('chart-3')).toBe('uplot');
  });
});
