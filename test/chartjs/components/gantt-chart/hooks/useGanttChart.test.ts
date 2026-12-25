import { act, createElement } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  GanttChartHookProps,
  GanttChartHookReturn,
} from '@/components/chartjs/components/gantt-chart/GanttChart.types';
import { useGanttChart } from '@/components/chartjs/components/gantt-chart/hooks/useGanttChart';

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

      expect(getResult().processedData).toEqual({ labels: ['A'], datasets: [] });
      expect(getResult().ganttOptions).toBeUndefined();
      expect(getResult().wrapperProps).toMatchObject({ 'data-testid': 'gantt-chart-test-id' });

      const customStyles = { wrapper: {} } as NonNullable<GanttChartHookProps['customStyles']>;
      update({ ...props, customStyles });
      expect(getResult().isReady).toBe(true);

      expect(getResult().processedData.datasets?.[0]).toMatchObject({
        backgroundColor: ['#123456'],
      });
      expect(getResult().ganttOptions).toMatchObject({ responsive: true });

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

      expect(getResult().processedData.datasets?.[0]).toMatchObject({
        backgroundColor: ['#abcdef'],
      });
      expect(getResult().ganttOptions).toMatchObject({
        scales: { x: { time: { unit: 'month' } } },
        plugins: { crosshair: { enabled: true } },
      });
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
