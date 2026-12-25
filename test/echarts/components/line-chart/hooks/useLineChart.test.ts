import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { useLineChart } from '@/components/echarts/components/line-chart/hooks/useLineChart';
import type {
  LineChartHookProps,
  LineChartHookReturn,
} from '@/components/echarts/components/line-chart/LineChart.types';
vi.mock('@wci-tech/core-ui-premium', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@wci-tech/core-ui-premium')>();
  const theme = {};
  return { ...actual, useTheme: () => ({ theme }) };
});
const props: LineChartHookProps = {
  data: { labels: ['Jan'], series: [{ label: 'A', data: [1] }] },
};
describe('useLineChart', () => {
  it('starts unready, resolves mounted colors and updates wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    const snapshots: LineChartHookReturn[] = [];
    const Harness = ({ attach, ...input }: LineChartHookProps & { attach: boolean }) => {
      const result = useLineChart(input);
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
      act(() => root.render(createElement(Harness, { ...props, attach: false })));
      expect(snapshots[snapshots.length - 1]?.isReady).toBe(false);
      act(() =>
        root.render(
          createElement(Harness, {
            ...props,
            attach: true,
            customStyles: { wrapper: {} } as NonNullable<LineChartHookProps['customStyles']>,
          }),
        ),
      );
      expect(snapshots[snapshots.length - 1]?.isReady).toBe(true);
      expect(snapshots[snapshots.length - 1]?.wrapperProps).toMatchObject({
        'data-appearance': 'solid',
      });
      act(() =>
        root.render(
          createElement(Harness, {
            ...props,
            attach: true,
            appearance: 'dashed',
            effect: 'bounce',
            options: { crosshair: true },
            className: 'custom',
            testId: 'custom-id',
          }),
        ),
      );
      expect(snapshots[snapshots.length - 1]?.wrapperProps).toMatchObject({
        'data-appearance': 'dashed',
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
