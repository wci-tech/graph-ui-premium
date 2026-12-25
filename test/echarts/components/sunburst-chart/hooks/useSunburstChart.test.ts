import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { ThemeProvider } from '@wci-tech/core-ui-premium';
import { useSunburstChart } from '@/components/echarts/components/sunburst-chart/hooks/useSunburstChart';
import { getSunburstConfig } from '@/components/echarts/components/sunburst-chart/sunburst.config';
vi.mock('@/common/utils/heatmapLabelColor.utils', () => ({
  createHeatmapLabelColorResolver:
    (_element: HTMLElement, getAccessibleTextColor: (backgroundColor: string) => string) =>
    (backgroundColor: string) =>
      getAccessibleTextColor(backgroundColor),
}));

vi.mock('@/components/echarts/utils/ECharts.utils', () => ({
  createEChartsOptions: vi.fn((definition: Parameters<typeof getSunburstConfig>[0]) =>
    getSunburstConfig(definition),
  ),
}));
vi.mock('@/components/echarts/utils/ECharts.animation', () => ({
  applyEChartsSeriesAnimation: vi.fn(() => ({ animationDuration: 123 })),
}));
type Input = Parameters<typeof useSunburstChart>[0] & { readonly attach: boolean };
it('prepares mounted options and updates animation and data', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const snapshots: ReturnType<typeof useSunburstChart>[] = [];
  const Harness = ({ attach, ...props }: Input) => {
    const result = useSunburstChart(props);
    snapshots.push(result);
    return createElement('div', { ref: attach ? result.wrapperRef : null });
  };
  const render = (input: Input, key: string) =>
    act(() =>
      root.render(createElement(ThemeProvider, null, createElement(Harness, { ...input, key }))),
    );
  try {
    render({ attach: false }, 'unmounted');
    expect(snapshots[snapshots.length - 1]?.chartOptions).toBeUndefined();
    render({ attach: true }, 'mounted');
    expect(snapshots[snapshots.length - 1]?.chartOptions).toMatchObject({ animationDuration: 123 });
    render(
      {
        attach: true,
        data: { series: [{ data: [{ name: 'A', value: 1 }] }] },
        options: { animation: false },
      },
      'mounted',
    );
    expect(snapshots[snapshots.length - 1]?.chartOptions).toMatchObject({
      animation: false,
      series: [{ data: [{ name: 'A' }] }],
    });
    render(
      {
        attach: true,
        series: [{ data: [{ name: 'B', value: 2 }] }],
        colors: { series: ['blue'] },
        className: 'custom',
        options: { animation: true },
      },
      'mounted',
    );
    expect(snapshots[snapshots.length - 1]?.chartOptions).toMatchObject({
      animationDuration: 123,
      series: [{ data: [{ name: 'B' }] }],
    });
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});
