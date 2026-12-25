import { describe, expect, it } from 'vitest';
import {
  AUTO_ENGINE_PRIORITY,
  DEFAULT_ENGINE,
  ENGINE_SUPPORTED_TYPES,
  supportsChartType,
} from '@/engines/engine.matrix';
import type { ChartType, ResolvedChartEngine } from '@/engines/engine.types';

const shared: ChartType[] = [
  'area',
  'bar',
  'bar-line',
  'line',
  'bubble',
  'candlestick',
  'doughnut',
  'funnel',
  'gantt',
  'heatmap',
  'pie',
  'radar',
  'scatter',
  'network',
  'stacked-area',
  'stacked-bar',
  'waterfall',
  'treemap',
  'gauge',
  'scatter-line',
];
const engines: ResolvedChartEngine[] = ['chartjs', 'echarts', 'uplot'];

describe('engine matrix', () => {
  it('defines default engine and priority', () => {
    expect(DEFAULT_ENGINE).toBe('chartjs');
    expect(AUTO_ENGINE_PRIORITY).toEqual(engines);
  });
  it('supports the expected chart types', () => {
    expect(new Set(ENGINE_SUPPORTED_TYPES.chartjs)).toEqual(new Set(shared));
    expect(new Set(ENGINE_SUPPORTED_TYPES.echarts)).toEqual(new Set([...shared, 'sunburst']));
    expect(ENGINE_SUPPORTED_TYPES.uplot).toEqual(['line']);
    for (const engine of engines) {
      for (const type of [...shared, 'sunburst', 'donut'] as ChartType[]) {
        const expected =
          engine === 'uplot'
            ? type === 'line'
            : shared.includes(type) || (engine === 'echarts' && type === 'sunburst');
        expect(supportsChartType(engine, type)).toBe(expected);
      }
    }
  });
});
