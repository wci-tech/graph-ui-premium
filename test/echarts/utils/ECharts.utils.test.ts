import { describe, expect, it, vi } from 'vitest';

import { isRecord } from '@/common/utils/Common.utils';
import type { EChartsDefinition, SupportedEChartType } from '@/components/echarts/ECharts.types';
import {
  createEChartsOptions,
  getBaseEChartsConfig,
  getChartSpecificEChartsConfig,
  isEChartsDefinition,
} from '@/components/echarts/utils/ECharts.utils';

vi.mock('@/common/utils/Common.utils', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/common/utils/Common.utils')>();

  return {
    ...actual,
    isRecord: vi.fn(actual.isRecord),
  };
});

vi.mock('@/components/echarts/components/area-chart/area.config', () => ({
  getAreaConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/bar-chart/bar.config', () => ({
  getBarConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/bar-line-chart/barLine.config', () => ({
  getBarLineConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/bubble-chart/bubble.config', () => ({
  getBubbleConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/candlestick-chart/candlestick.config', () => ({
  getCandlestickConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/doughnut-chart/doughnut.config', () => ({
  getDoughnutConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/funnel-chart/funnel.config', () => ({
  getFunnelConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/gantt-chart/gantt.config', () => ({
  getGanttConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/gauge-meter/gauge.config', () => ({
  getGaugeConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/heatmap-chart/heatmap.config', () => ({
  getHeatmapConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/pie-chart/pie.config', () => ({
  getPieConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/radar-chart/radar.config', () => ({
  getRadarConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/scatter-chart/scatter.config', () => ({
  getScatterConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/scatter-line-chart/scatterLine.config', () => ({
  getScatterLineConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/stacked-area-chart/stackedArea.config', () => ({
  getStackedAreaConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/stacked-bar-chart/stackedBar.config', () => ({
  getStackedBarConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/sunburst-chart/sunburst.config', () => ({
  getSunburstConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/line-chart/line.config', () => ({
  getLineConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/network-graph/network.config', () => ({
  getNetworkConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/treemap-chart/treemap.config', () => ({
  getTreemapConfig: vi.fn(() => ({ animation: false })),
}));

vi.mock('@/components/echarts/components/waterfall-chart/waterfall.config', () => ({
  getWaterfallConfig: vi.fn(() => ({ animation: false })),
}));

const types = [
  'area',
  'bar',
  'bar-line',
  'bubble',
  'candlestick',
  'doughnut',
  'funnel',
  'gantt',
  'gauge',
  'heatmap',
  'line',
  'network',
  'pie',
  'radar',
  'scatter',
  'scatter-line',
  'stacked-area',
  'stacked-bar',
  'sunburst',
  'treemap',
  'waterfall',
] as const satisfies readonly SupportedEChartType[];

const fields = {
  labels: [],
  series: [],
  funnelAlign: 'center',
  sort: 'none',
  gap: 2,
  minSize: '0%',
  maxSize: '100%',
  showLegend: true,
  boldLabels: false,
  boldLegends: false,
  funnelChartColors: {},
  scatterChartColors: {},
  scatterLineChartColors: {},
  stackedAreaChartColors: {},
  stackedBarChartColors: {},
  appearance: 'basic',
  horizontal: false,
  stackId: 'a',
  maxBarWidth: 20,
};

const validatedTypes = [
  'funnel',
  'scatter',
  'scatter-line',
  'stacked-area',
  'stacked-bar',
] as const;

const validationFields = {
  funnel: [
    'labels',
    'series',
    'funnelAlign',
    'sort',
    'gap',
    'minSize',
    'maxSize',
    'showLegend',
    'boldLabels',
    'boldLegends',
    'funnelChartColors',
  ],
  scatter: ['series', 'scatterChartColors'],
  'scatter-line': ['series', 'scatterLineChartColors'],
  'stacked-area': ['labels', 'series', 'appearance', 'stackedAreaChartColors'],
  'stacked-bar': [
    'labels',
    'series',
    'horizontal',
    'stackId',
    'showLegend',
    'boldLabels',
    'boldLegends',
    'maxBarWidth',
    'stackedBarChartColors',
  ],
};

const cast = (value: unknown): EChartsDefinition => value as EChartsDefinition;

describe('ECharts.utils', () => {
  it.each(types)('dispatches %s configuration', (type) => {
    const definition = { ...fields, type };

    expect(isEChartsDefinition(definition)).toBe(true);

    expect(getChartSpecificEChartsConfig(cast(definition))).toEqual({
      animation: false,
    });

    expect(createEChartsOptions(definition)).toMatchObject({
      animation: false,
    });

    expect(getBaseEChartsConfig(type)).toMatchObject({
      backgroundColor: 'transparent',
      animation: true,
      tooltip: {
        trigger: ['pie', 'doughnut', 'gauge', 'scatter', 'funnel', 'sunburst'].includes(type)
          ? 'item'
          : 'axis',
        axisPointer: {
          type: ['bar', 'bar-line'].includes(type) ? 'shadow' : 'line',
        },
        backgroundColor: 'var(--wci-overlay-white-10)',
        textStyle: {
          color: 'var(--wci-black)',
        },
      },
    });
  });

  it('rejects invalid definitions', () => {
    const invalidDefinitions = [
      null,
      undefined,
      [],
      1,
      '',
      true,
      {},
      { type: null },
      { type: undefined },
      { type: 1 },
      { type: 'unknown' },
    ];

    for (const definition of invalidDefinitions) {
      expect(isEChartsDefinition(definition)).toBe(false);
      expect(createEChartsOptions(definition)).toEqual({});
    }

    expect(getChartSpecificEChartsConfig(cast({ type: 'unknown' }))).toEqual({});
  });

  it.each(validatedTypes)('validates all required %s fields', (type) => {
    for (const key of validationFields[type]) {
      const definition = {
        ...fields,
        type,
        [key]: null,
      };

      expect(getChartSpecificEChartsConfig(cast(definition))).toEqual({});
    }
  });

  it('supports a function-based funnel sort', () => {
    const definition = {
      ...fields,
      type: 'funnel',
      sort: () => 0,
    };

    expect(getChartSpecificEChartsConfig(cast(definition))).toEqual({
      animation: false,
    });
  });

  it('supports smooth stacked area appearance', () => {
    const definition = {
      ...fields,
      type: 'stacked-area',
      appearance: 'smooth',
    };

    expect(getChartSpecificEChartsConfig(cast(definition))).toEqual({
      animation: false,
    });
  });

  it.each(validatedTypes)('rejects a non-record definition inside the %s validator', (type) => {
    vi.mocked(isRecord).mockReturnValueOnce(false);

    expect(
      getChartSpecificEChartsConfig(
        cast({
          ...fields,
          type,
        }),
      ),
    ).toEqual({});
  });

  it.each(validatedTypes)('rejects a changed chart type inside the %s validator', (type) => {
    const getType = vi.fn().mockReturnValueOnce(type).mockReturnValue('unknown');

    const definition = {
      ...fields,
      get type() {
        return getType();
      },
    };

    expect(getChartSpecificEChartsConfig(cast(definition))).toEqual({});

    expect(getType).toHaveBeenCalledTimes(2);
  });

  it('rejects a chart type that changes after definition validation', () => {
    const getType = vi.fn().mockReturnValueOnce('area').mockReturnValue('unknown');

    const definition = {
      ...fields,
      get type() {
        return getType();
      },
    };

    expect(createEChartsOptions(definition)).toEqual({});

    expect(getType).toHaveBeenCalledTimes(2);
  });

  it('rejects a non-string chart type after definition validation', () => {
    const getType = vi.fn().mockReturnValueOnce('area').mockReturnValue(undefined);

    const definition = {
      ...fields,
      get type() {
        return getType();
      },
    };

    expect(createEChartsOptions(definition)).toEqual({});
  });

  it.each(validatedTypes)('returns base configuration for an invalid %s definition', (type) => {
    const definition = { type };

    expect(isEChartsDefinition(definition)).toBe(true);

    expect(createEChartsOptions(definition)).toEqual(getBaseEChartsConfig(type));
  });
});
