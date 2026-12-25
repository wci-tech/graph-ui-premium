import { act, createElement } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  DoughnutChartHookProps,
  DoughnutChartHookReturn,
} from '@/components/echarts/components/doughnut-chart/DoughnutChart.types';
import { useDoughnutChart } from '@/components/echarts/components/doughnut-chart/hooks/useDoughnutChart';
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
  return { ...actual, useTheme: () => ({ theme }) };
});

const props: DoughnutChartHookProps = {
  data: { labels: ['A'], series: [{ label: 'Sales', data: [12] }] },
};
const style = Object.fromEntries(
  [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)].map((key) => [
    key,
    '#123456',
  ]),
) as CSSProperties;

describe('useDoughnutChart', () => {
  it('starts unready, resolves mounted colors and updates options and wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    let latest: DoughnutChartHookReturn | undefined;
    const getResult = () => {
      if (!latest) throw new Error('Hook has not rendered');
      return latest;
    };

    const Harness = ({ attach, ...input }: DoughnutChartHookProps & { attach: boolean }) => {
      const result = useDoughnutChart(input);
      latest = result;
      return createElement('div', {
        ref: attach ? result.wrapperRef : undefined,
        style,
      });
    };
    const update = (input: DoughnutChartHookProps, attach = true) => {
      act(() => root.render(createElement(Harness, { ...input, attach })));
    };

    try {
      update(props, false);
      expect(getResult().isReady).toBe(false);

      expect(getResult().definition).toBeUndefined();
      expect(getResult().chartOptions).toBeUndefined();
      expect(getResult().wrapperProps).toMatchObject({
        'data-testid': 'echarts-doughnut-chart-test-id',
        'data-effect': 'none',
      });

      const customStyles = { wrapper: {} } as NonNullable<DoughnutChartHookProps['customStyles']>;
      update({ ...props, customStyles });
      expect(getResult().isReady).toBe(true);

      expect(getResult().definition).toMatchObject({
        labels: ['A'],
        doughnutChartColors: { series: CHART_COLOR_VARIABLES.map(() => '#123456') },
      });
      expect(getResult().chartOptions).toMatchObject({ animation: true });
      expect(createEChartsOptions).toHaveBeenCalledWith(getResult().definition);
      expect(applyEChartsSeriesAnimation).toHaveBeenCalledWith({ animation: true }, undefined);

      update({
        ...props,
        customStyles,
        rendererCustomStyles: { container: {} } as NonNullable<
          DoughnutChartHookProps['rendererCustomStyles']
        >,
        effect: 'bounce',
        className: 'custom-doughnut',
        testId: 'custom-id',
        colors: { series: ['#abcdef'] },
        options: { innerRadius: 40, boldLabels: true, boldLegends: true, showLegend: false },
      });
      expect(getResult().isReady).toBe(true);
      expect(getResult().wrapperProps).toMatchObject({
        className: 'custom-doughnut',
        'data-testid': 'custom-id',
        'data-effect': 'bounce',
      });

      expect(getResult().definition).toMatchObject({
        doughnutChartOptions: { innerRadius: 40 },
        doughnutChartColors: { series: ['#abcdef'] },
      });
      expect(getResult().chartOptions).toMatchObject({ legend: { show: false } });
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
