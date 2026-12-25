import { act, createElement } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  BarChartHookProps,
  BarChartHookReturn,
} from '@/components/echarts/components/bar-chart/BarChart.types';
import { useBarChart } from '@/components/echarts/components/bar-chart/hooks/useBarChart';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';
import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';

vi.mock('@/components/echarts/utils/ECharts.utils', () => ({
  createEChartsOptions: vi.fn(() => ({ animation: true })),
}));
vi.mock('@/components/echarts/utils/ECharts.animation', () => ({
  applyEChartsSeriesAnimation: vi.fn((options: unknown) => options),
}));

const props: BarChartHookProps = {
  data: { labels: ['Jan'], series: [{ label: 'Sales', data: [12] }] },
};
const style = Object.fromEntries(
  [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)].map((key) => [
    key,
    '#123456',
  ]),
) as CSSProperties;

describe('useBarChart', () => {
  it('starts unready, resolves mounted colors and updates options and wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    let latest: BarChartHookReturn | undefined;
    const getResult = () => {
      if (!latest) throw new Error('Hook has not rendered');
      return latest;
    };

    const Harness = ({ attach, ...input }: BarChartHookProps & { attach: boolean }) => {
      const result = useBarChart(input);
      latest = result;
      return createElement('div', {
        ref: attach ? result.wrapperRef : undefined,
        style,
      });
    };
    const update = (input: BarChartHookProps, attach = true) => {
      act(() => root.render(createElement(Harness, { ...input, attach })));
    };

    try {
      update(props, false);
      expect(getResult().isReady).toBe(false);

      expect(getResult().definition).toBeUndefined();
      expect(getResult().chartOptions).toBeUndefined();
      expect(getResult().wrapperProps).toMatchObject({
        'data-testid': 'echarts-bar-chart-test-id',
        'data-effect': 'none',
        'data-orientation': 'vertical',
      });

      const customStyles = { wrapper: {} } as NonNullable<BarChartHookProps['customStyles']>;
      update({ ...props, customStyles });
      expect(getResult().isReady).toBe(true);

      expect(getResult().definition).toMatchObject({
        horizontal: false,
        barWidth: 44,
        boldLabels: false,
        boldLegends: false,
        series: [{ color: '#123456' }],
      });
      expect(getResult().chartOptions).toMatchObject({ animation: true });
      expect(createEChartsOptions).toHaveBeenCalledWith(getResult().definition);
      expect(applyEChartsSeriesAnimation).toHaveBeenCalledWith({ animation: true }, undefined);

      update({
        ...props,
        customStyles,
        rendererCustomStyles: { container: {} } as NonNullable<
          BarChartHookProps['rendererCustomStyles']
        >,
        effect: 'bounce',
        className: 'custom-bar',
        testId: 'custom-id',
        colors: { series: ['#abcdef'] },
        options: {
          horizontal: true,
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
      });

      expect(getResult().wrapperProps).toMatchObject({ 'data-orientation': 'horizontal' });
      expect(getResult().definition).toMatchObject({
        horizontal: true,
        barWidth: 20,
        boldLabels: true,
        boldLegends: true,
        series: [{ color: '#abcdef' }],
      });
      expect(getResult().chartOptions).toMatchObject({ tooltip: { trigger: 'axis' } });
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
