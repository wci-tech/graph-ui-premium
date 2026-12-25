import { act, createElement } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  BarLineChartHookProps,
  BarLineChartHookReturn,
} from '@/components/echarts/components/bar-line-chart/BarLineChart.types';
import { useBarLineChart } from '@/components/echarts/components/bar-line-chart/hooks/useBarLineChart';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';
import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';

vi.mock('@/components/echarts/utils/ECharts.utils', () => ({
  createEChartsOptions: vi.fn(() => ({ animation: true })),
}));
vi.mock('@/components/echarts/utils/ECharts.animation', () => ({
  applyEChartsSeriesAnimation: vi.fn((options: unknown) => options),
}));

const props: BarLineChartHookProps = {
  data: {
    labels: ['Jan'],
    series: [
      { type: 'bar', label: 'Sales', data: [12] },
      { type: 'line', label: 'Forecast', data: [8] },
    ],
  },
};
const style = Object.fromEntries(
  [
    ...CHART_COLOR_VARIABLES,
    ...Object.values(CHART_TOKEN_VARIABLES),
    '--wci-chart-green',
    '--wci-chart-red',
  ].map((key) => [key, '#123456']),
) as CSSProperties;

describe('useBarLineChart', () => {
  it('starts unready, resolves mounted colors and updates options and wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    let latest: BarLineChartHookReturn | undefined;
    const getResult = () => {
      if (!latest) throw new Error('Hook has not rendered');
      return latest;
    };

    const Harness = ({ attach, ...input }: BarLineChartHookProps & { attach: boolean }) => {
      const result = useBarLineChart(input);
      latest = result;
      return createElement('div', {
        ref: attach ? result.wrapperRef : undefined,
        style,
      });
    };
    const update = (input: BarLineChartHookProps, attach = true) => {
      act(() => root.render(createElement(Harness, { ...input, attach })));
    };

    try {
      update(props, false);
      expect(getResult().isReady).toBe(false);

      expect(getResult().definition).toBeUndefined();
      expect(getResult().chartOptions).toBeUndefined();
      expect(getResult().wrapperProps).toMatchObject({
        'data-testid': 'echarts-bar-line-chart-test-id',
        'data-effect': 'none',
        'data-appearance': 'smooth',
      });

      const customStyles = { wrapper: {} } as NonNullable<BarLineChartHookProps['customStyles']>;
      update({ ...props, customStyles });
      expect(getResult().isReady).toBe(true);

      expect(getResult().definition).toMatchObject({
        touchBarTop: true,
        barWidth: 44,
        appearance: 'smooth',
        showTrendPoints: true,
        boldLabels: false,
        boldLegends: false,
        series: [{ color: '#123456' }, { color: '#123456' }],
      });
      expect(getResult().chartOptions).toMatchObject({ animation: true });
      expect(createEChartsOptions).toHaveBeenCalledWith(getResult().definition);
      expect(applyEChartsSeriesAnimation).toHaveBeenCalledWith({ animation: true }, undefined);

      update({
        ...props,
        customStyles,
        rendererCustomStyles: { container: {} } as NonNullable<
          BarLineChartHookProps['rendererCustomStyles']
        >,
        appearance: 'basic',
        showTrendPoints: false,
        effect: 'bounce',
        className: 'custom-bar',
        testId: 'custom-id',
        colors: { series: ['#abcdef'] },
        options: {
          alignLineToBars: false,
          barWidth: 20,
          boldLabels: true,
          boldLegends: true,
          crosshair: true,
        },
      });
      expect(getResult().isReady).toBe(true);
      expect(getResult().wrapperProps).toMatchObject({
        className: 'custom-bar',
        'data-testid': 'custom-id',
        'data-effect': 'bounce',
        'data-appearance': 'basic',
      });

      expect(getResult().definition).toMatchObject({
        touchBarTop: false,
        barWidth: 20,
        appearance: 'basic',
        showTrendPoints: false,
        boldLabels: true,
        boldLegends: true,
        series: [{ color: '#abcdef' }, { color: '#abcdef' }],
      });
      expect(getResult().chartOptions).toMatchObject({ tooltip: { trigger: 'axis' } });

      update({ ...props, customStyles, options: { touchBarTop: false } });
      expect(getResult().definition).toMatchObject({ touchBarTop: false });
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
