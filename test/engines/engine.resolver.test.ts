import { describe, expect, it } from 'vitest';
import { resolveChartEngine } from '@/engines/engine.resolver';
import type { ChartEngine, ChartType, ResolvedChartEngine } from '@/engines/engine.types';

const cases: { engine: ChartEngine; type: ChartType; expected: ResolvedChartEngine | null }[] = [
  { engine: 'chart-1', type: 'area', expected: 'chartjs' },
  { engine: 'chart-2', type: 'sunburst', expected: 'echarts' },
  { engine: 'chart-3', type: 'line', expected: 'uplot' },
  { engine: 'chart-1', type: 'sunburst', expected: null },
  { engine: 'chart-2', type: 'donut', expected: null },
  { engine: 'chart-3', type: 'bar', expected: null },
  { engine: 'auto', type: 'line', expected: 'chartjs' },
  { engine: 'auto', type: 'sunburst', expected: 'echarts' },
  { engine: 'auto', type: 'donut', expected: null },
];

describe('resolveChartEngine', () => {
  it.each(cases)('resolves $engine for $type', ({ engine, type, expected }) => {
    expect(resolveChartEngine({ engine, type })).toBe(expected);
  });
  it('defaults to automatic selection when engine is omitted', () => {
    expect(resolveChartEngine({ type: 'area' })).toBe('chartjs');
    expect(resolveChartEngine({ type: 'sunburst' })).toBe('echarts');
  });
});
