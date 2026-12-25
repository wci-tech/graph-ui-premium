import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import { useAreaChart } from '@/components/echarts/components/area-chart/hooks/useAreaChart';
import type {
  AreaChartHookProps,
  AreaChartHookReturn,
} from '@/components/echarts/components/area-chart/AreaChart.types';
const props: AreaChartHookProps = {
  data: { labels: ['Jan'], series: [{ label: 'A', data: [1] }] },
};
describe('useAreaChart', () => {
  it('starts unready, resolves mounted colors and updates wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    const snapshots: AreaChartHookReturn[] = [];
    const Harness = ({ attach, ...input }: AreaChartHookProps & { attach: boolean }) => {
      const result = useAreaChart(input);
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
            customStyles: { wrapper: {} } as NonNullable<AreaChartHookProps['customStyles']>,
          }),
        ),
      );
      expect(snapshots[snapshots.length - 1]?.isReady).toBe(true);
      expect(snapshots[snapshots.length - 1]?.wrapperProps).toMatchObject({
        'data-appearance': 'smooth',
      });
      act(() =>
        root.render(
          createElement(Harness, {
            ...props,
            attach: true,
            appearance: 'basic',
            effect: 'bounce',
            className: 'custom',
            testId: 'custom-id',
          }),
        ),
      );
      expect(snapshots[snapshots.length - 1]?.wrapperProps).toMatchObject({
        'data-appearance': 'basic',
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
