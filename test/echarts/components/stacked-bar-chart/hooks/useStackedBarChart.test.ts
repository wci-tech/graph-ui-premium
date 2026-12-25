import { ThemeProvider } from '@wci-tech/core-ui-premium';
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { useStackedBarChart } from '@/components/echarts/components/stacked-bar-chart/hooks/useStackedBarChart';
import type {
  StackedBarChartHookProps,
  StackedBarChartHookReturn,
} from '@/components/echarts/components/stacked-bar-chart/StackedBarChart.types';
const props: StackedBarChartHookProps = {
  data: { labels: ['Jan'], series: [{ label: 'A', data: [1] }] },
};
describe('useStackedBarChart', () => {
  it('starts unready, resolves mounted colors and updates wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    const snapshots: StackedBarChartHookReturn[] = [];
    const Harness = ({ attach, ...input }: StackedBarChartHookProps & { attach: boolean }) => {
      const result = useStackedBarChart(input);
      snapshots.push(result);
      return createElement('div', {
        ref: attach
          ? (element: HTMLDivElement | null) => {
              if (element)
                for (const key of [
                  ...CHART_COLOR_VARIABLES,
                  ...Object.values(CHART_TOKEN_VARIABLES),
                ])
                  element.style.setProperty(key, '#123456');
              (result.wrapperRef as { current: HTMLDivElement | null }).current = element;
            }
          : undefined,
      });
    };
    try {
      act(() =>
        root.render(
          createElement(ThemeProvider, null, createElement(Harness, { ...props, attach: false })),
        ),
      );
      expect(snapshots[snapshots.length - 1]?.isReady).toBe(false);
      act(() =>
        root.render(
          createElement(
            ThemeProvider,
            null,
            createElement(Harness, {
              ...props,
              attach: true,
              customStyles: { wrapper: {} } as NonNullable<
                StackedBarChartHookProps['customStyles']
              >,
            }),
          ),
        ),
      );
      expect(snapshots[snapshots.length - 1]?.isReady).toBe(true);
      expect(snapshots[snapshots.length - 1]?.wrapperProps).toMatchObject({
        'data-crosshair': false,
      });
      act(() =>
        root.render(
          createElement(
            ThemeProvider,
            null,
            createElement(Harness, {
              ...props,
              attach: true,
              options: {
                horizontal: true,
                stackId: 'custom',
                barWidth: 20,
                maxBarWidth: 10,
                crosshair: true,
              },
              effect: 'bounce',
              className: 'custom',
              testId: 'custom-id',
            }),
          ),
        ),
      );
      act(() =>
        root.render(
          createElement(
            ThemeProvider,
            null,
            createElement(Harness, {
              ...props,
              attach: true,
              options: { animation: false, crosshair: true },
              effect: 'bounce',
              className: 'custom',
              testId: 'custom-id',
            }),
          ),
        ),
      );
      expect(snapshots[snapshots.length - 1]?.chartOptions?.animation).toBe(false);
      expect(snapshots[snapshots.length - 1]?.wrapperProps).toMatchObject({
        'data-effect': 'bounce',
        'data-testid': 'custom-id',
        className: 'custom',
      });
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
