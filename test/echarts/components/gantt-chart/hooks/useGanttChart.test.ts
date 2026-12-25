import { act, createElement } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  GanttChartHookProps,
  GanttChartHookReturn,
} from '@/components/echarts/components/gantt-chart/GanttChart.types';
import { useGanttChart } from '@/components/echarts/components/gantt-chart/hooks/useGanttChart';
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

const props: GanttChartHookProps = { data: [{ label: 'A', start: 1000, end: 2000 }] };
const style = Object.fromEntries(
  [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)].map((key) => [
    key,
    '#123456',
  ]),
) as CSSProperties;

describe('useGanttChart', () => {
  it('starts unready, resolves mounted colors and updates options and wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    let latest: GanttChartHookReturn | undefined;
    const getResult = () => {
      if (!latest) throw new Error('Hook has not rendered');
      return latest;
    };

    const Harness = ({ attach, ...input }: GanttChartHookProps & { attach: boolean }) => {
      const result = useGanttChart(input);
      latest = result;
      return createElement('div', {
        ref: attach ? result.wrapperRef : undefined,
        style,
      });
    };
    const update = (input: GanttChartHookProps, attach = true) => {
      act(() => root.render(createElement(Harness, { ...input, attach })));
    };

    try {
      update(props, false);
      expect(getResult().isReady).toBe(false);

      expect(getResult().definition).toBeUndefined();
      expect(getResult().chartOptions).toBeUndefined();
      expect(getResult().wrapperProps).toMatchObject({
        'data-testid': 'echarts-gantt-chart-test-id',
        'data-effect': 'none',
      });

      const customStyles = { wrapper: {} } as NonNullable<GanttChartHookProps['customStyles']>;
      update({ ...props, customStyles });
      expect(getResult().isReady).toBe(true);

      expect(getResult().definition).toMatchObject({
        data: [{ label: 'A', start: 1000, end: 2000, color: '#123456' }],
        ganttChartColors: { series: CHART_COLOR_VARIABLES.map(() => '#123456') },
      });
      expect(getResult().chartOptions).toMatchObject({ animation: true });
      expect(createEChartsOptions).toHaveBeenCalledWith(getResult().definition);
      expect(applyEChartsSeriesAnimation).toHaveBeenCalledWith({ animation: true }, undefined);

      update({
        ...props,
        customStyles,
        rendererCustomStyles: { container: {} } as NonNullable<
          GanttChartHookProps['rendererCustomStyles']
        >,
        effect: 'bounce',
        className: 'custom-gantt',
        testId: 'custom-id',
        colors: { series: ['#abcdef'] },
        options: { timeUnit: 'month', boldLabels: true, boldLegends: true, crosshair: true },
      });
      expect(getResult().isReady).toBe(true);
      expect(getResult().wrapperProps).toMatchObject({
        className: 'custom-gantt',
        'data-testid': 'custom-id',
        'data-effect': 'bounce',
      });

      expect(getResult().definition).toMatchObject({
        ganttChartOptions: { timeUnit: 'month' },
        ganttChartColors: { series: ['#abcdef'] },
      });
      expect(getResult().chartOptions).toMatchObject({
        tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
      });
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
