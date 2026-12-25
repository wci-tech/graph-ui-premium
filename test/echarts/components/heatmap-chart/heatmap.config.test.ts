import { describe, expect, it, vi } from 'vitest';
import { getHeatmapConfig } from '@/components/echarts/components/heatmap-chart/heatmap.config';
import type { HeatmapChartDefinition } from '@/components/echarts/components/heatmap-chart/base/BaseHeatmapChart.utils';

const resolveLabelColor = vi.fn(() => '#ffffff');
const definition: HeatmapChartDefinition = {
  type: 'heatmap',
  xLabels: ['A & <"\'>', 'B'],
  yLabels: ['C', 'D'],
  series: [
    { label: 'Heat', data: [{ value: [0, 0, 50] }, { value: [1, 1, 100], color: '#ff0000' }] },
  ],
  heatmapChartColors: {
    series: ['#123456', '#abcdef'],
    axisText: '#111111',
    axisLine: '#222222',
    grid: '#333333',
    tooltipBackground: '#ffffff',
    tooltipText: '#111111',
    tooltipBorder: '#444444',
  },
  enableHover: true,
  showLabels: true,
  boldLabels: false,
  usePalette: true,
  cellSizeMode: 'equal',
  cellMinSizeRatio: 0.45,
  cellGap: 3,
  cellBorderRadius: 4,
  crosshair: false,
  resolveLabelColor,
};
const config = (value: HeatmapChartDefinition) =>
  getHeatmapConfig(value as unknown as Parameters<typeof getHeatmapConfig>[0]);
type Api = {
  value: (index: number) => unknown;
  coord: (point: number[]) => (number | undefined)[];
  size?: (point: number[]) => unknown;
  style: () => Record<string, unknown>;
};
type RenderItem = (params: { dataIndex: number }, api: Api) => unknown;
const renderer = (value: HeatmapChartDefinition) => {
  const result = config(value);
  return (result.series as unknown as { renderItem: RenderItem }[])?.[0]?.renderItem as RenderItem;
};
const api = (value = 50): Api => ({
  value: (index) => [0, 0, value][index],
  coord: () => [100, 80],
  size: () => [40, 30],
  style: () => ({ fill: '#abcdef', opacity: 0.5 }),
});

describe('getHeatmapConfig', () => {
  it('creates axes, visual map, custom series and escaped tooltip', () => {
    const result = config(definition);
    expect(result).toMatchObject({
      xAxis: {
        data: definition.xLabels,
        axisLabel: { fontWeight: 'normal' },
        axisPointer: { show: false },
      },
      yAxis: { data: definition.yLabels, inverse: true },
      axisPointer: { show: false, triggerOn: 'mousemove|click' },
      visualMap: { min: 0, max: 100, inRange: { color: definition.heatmapChartColors.series } },
      series: [
        {
          type: 'custom',
          name: 'Heat',
          silent: false,
          data: [{ value: [0, 0, 50] }, { value: [1, 1, 100], itemStyle: { color: '#ff0000' } }],
        },
      ],
    });
    const tooltip = result.tooltip as unknown as { formatter: (params: unknown) => string };
    const expected = 'A &amp; &lt;&quot;&#39;&gt; / C: <b>50</b>';
    expect(tooltip.formatter({ value: [0, 0, 50] })).toBe(expected);
    expect(tooltip.formatter([{ value: [0, 0, 50] }])).toBe(expected);
    expect(tooltip.formatter({ value: [99, 98, 10] })).toBe('99 / 98: <b>10</b>');
    expect(tooltip.formatter(null)).toBe('');
    expect(tooltip.formatter({ value: 2 })).toBe('');
  });
  it('supports palette fallback, extended value range, name fallback and disabled hover', () => {
    const result = config({
      ...definition,
      enableHover: false,
      boldLabels: true,
      crosshair: true,
      usePalette: false,
      series: [{ name: 'Named', data: [{ value: [0, 0, -20] }, { value: [1, 1, 150] }] }],
      heatmapChartColors: { ...definition.heatmapChartColors, series: [] },
    });
    expect(result).toMatchObject({
      xAxis: { axisLabel: { fontWeight: 'bold' }, axisPointer: { show: true } },
      axisPointer: { show: true, triggerOn: 'none' },
      tooltip: { show: false },
      visualMap: { min: -20, max: 150, inRange: { color: [expect.any(String), '#222222'] } },
      series: [{ name: 'Named', silent: true }],
    });
    expect(config({ ...definition, series: [] }).series).toMatchObject([
      { name: 'Heatmap', data: [] },
    ]);
  });
});
describe('heatmap renderItem', () => {
  it('draws equal cells with accessible text and explicit point colors', () => {
    const render = renderer(definition);
    expect(render({ dataIndex: 0 }, api())).toMatchObject({
      type: 'rect',
      shape: { x: 81.5, y: 66.5, width: 37, height: 27, r: 4 },
      style: { fill: '#abcdef', lineWidth: 1, stroke: '#333333' },
      textContent: { style: { text: '50', fill: '#ffffff', fontWeight: 'normal' } },
    });
    expect(resolveLabelColor).toHaveBeenCalledWith('#abcdef', 0.5);
    expect(render({ dataIndex: 1 }, api(100))).toMatchObject({ style: { fill: '#ff0000' } });
    expect(render({ dataIndex: 99 }, { ...api(), style: () => ({}) })).toMatchObject({
      style: { fill: '#123456' },
    });
    expect(resolveLabelColor).toHaveBeenCalledWith('#123456', 1);
    expect(
      render({ dataIndex: 0 }, { ...api(), style: () => ({ fill: { type: 'linear' } }) }),
    ).toMatchObject({ textContent: { style: { fill: '#ffffff' } } });
  });
  it('uses value-sized cells, scalar sizes and missing size defaults', () => {
    const render = renderer({
      ...definition,
      cellSizeMode: 'value',
      cellMinSizeRatio: 0.2,
      cellGap: 0,
      boldLabels: true,
    });
    expect(render({ dataIndex: 0 }, { ...api(), size: () => 40 })).toMatchObject({
      shape: { width: expect.closeTo(24), height: expect.closeTo(24) },
      style: { lineWidth: 0 },
      textContent: { style: { fontWeight: 'bold' } },
    });
    const { size: _size, ...withoutSize } = api(100);
    expect(render({ dataIndex: 0 }, withoutSize)).toMatchObject({
      shape: { width: 24, height: 24 },
    });
    expect(render({ dataIndex: 0 }, { ...api(100), size: () => [] })).toMatchObject({
      shape: { width: 24, height: 24 },
    });
    expect(render({ dataIndex: 0 }, { ...api(-10), size: () => [-40, -30] })).toMatchObject({
      shape: { width: 8, height: 6, r: 3 },
    });
  });
  it('skips invalid geometry and hides labels when requested', () => {
    const render = renderer({ ...definition, showLabels: false });
    expect(render({ dataIndex: 0 }, { ...api(), coord: () => [undefined, 80] })).toBeUndefined();
    expect(render({ dataIndex: 0 }, { ...api(), coord: () => [100, undefined] })).toBeUndefined();
    expect(render({ dataIndex: 0 }, { ...api(), size: () => [0, 30] })).toBeUndefined();
    expect(render({ dataIndex: 0 }, { ...api(), size: () => [40, 0] })).toBeUndefined();
    const result = render({ dataIndex: 0 }, api());
    expect(result).not.toHaveProperty('textContent');
  });
});
