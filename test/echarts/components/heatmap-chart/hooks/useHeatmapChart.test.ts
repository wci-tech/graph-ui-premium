import { act, createElement } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  HeatmapChartHookProps,
  HeatmapChartHookReturn,
} from '@/components/echarts/components/heatmap-chart/HeatmapChart.types';
import { useHeatmapChart } from '@/components/echarts/components/heatmap-chart/hooks/useHeatmapChart';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';
import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';

vi.mock('@/components/echarts/utils/ECharts.utils', () => ({
  createEChartsOptions: vi.fn(() => ({ animation: true })),
}));
vi.mock('@/components/echarts/utils/ECharts.animation', () => ({
  applyEChartsSeriesAnimation: vi.fn((options: unknown) => options),
}));

vi.mock('@wci-tech/core-ui-premium', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@wci-tech/core-ui-premium')>();
  const theme = {};
  const accessible = () => '#ffffff';
  return { ...actual, useTheme: () => ({ theme }), useAccessibleTextColor: () => accessible };
});

vi.mock('@/common/utils/heatmapLabelColor.utils', () => ({
  createHeatmapLabelColorResolver: () => () => '#ffffff',
}));

const props: HeatmapChartHookProps = {
  data: { xLabels: ['A'], yLabels: ['B'], series: [{ label: 'A', data: [[0, 0, 25]] }] },
};
const style = Object.fromEntries(
  [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)].map((key) => [
    key,
    '#123456',
  ]),
) as CSSProperties;

describe('useHeatmapChart', () => {
  it('starts unready, resolves mounted colors and updates options and wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    let latest: HeatmapChartHookReturn | undefined;
    const getResult = () => {
      if (!latest) throw new Error('Hook has not rendered');
      return latest;
    };

    const Harness = ({ attach, ...input }: HeatmapChartHookProps & { attach: boolean }) => {
      const result = useHeatmapChart(input);
      latest = result;
      return createElement('div', {
        ref: attach ? result.wrapperRef : undefined,
        style,
      });
    };
    const update = (input: HeatmapChartHookProps, attach = true) => {
      act(() => root.render(createElement(Harness, { ...input, attach })));
    };

    try {
      update(props, false);
      expect(getResult().isReady).toBe(false);

      expect(getResult().definition).toBeUndefined();
      expect(getResult().chartOptions).toBeUndefined();
      expect(getResult().wrapperProps).toMatchObject({
        'data-testid': 'echarts-heatmap-chart-test-id',
        'data-effect': 'none',
      });

      const customStyles = { wrapper: {} } as NonNullable<HeatmapChartHookProps['customStyles']>;
      update({ ...props, customStyles });
      expect(getResult().isReady).toBe(true);

      expect(getResult().definition).toMatchObject({
        series: [{ label: 'A', data: [{ value: [0, 0, 25] }] }],
        heatmapChartColors: { series: CHART_COLOR_VARIABLES.map(() => '#123456') },
      });
      expect(getResult().chartOptions).toMatchObject({ animation: true });
      expect(createEChartsOptions).toHaveBeenCalledWith(getResult().definition);
      expect(applyEChartsSeriesAnimation).toHaveBeenCalledWith({ animation: true }, undefined);

      update({
        ...props,
        customStyles,
        rendererCustomStyles: { container: {} } as NonNullable<
          HeatmapChartHookProps['rendererCustomStyles']
        >,
        effect: 'bounce',
        className: 'custom-heatmap',
        testId: 'custom-id',
        colors: { series: ['#abcdef'] },
        options: { boldLabels: true, boldLegends: true, crosshair: true },
      });
      expect(getResult().isReady).toBe(true);
      expect(getResult().wrapperProps).toMatchObject({
        className: 'custom-heatmap',
        'data-testid': 'custom-id',
        'data-effect': 'bounce',
        'data-crosshair': true,
      });

      expect(getResult().definition).toMatchObject({
        crosshair: true,
        heatmapChartColors: { series: ['#abcdef'] },
      });
      expect(getResult().chartOptions).toMatchObject({ axisPointer: { show: true } });

      update({ ...props, customStyles, options: { enableHover: false, crosshair: true } });
      expect(getResult().wrapperProps).toMatchObject({ 'data-crosshair': false });
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
