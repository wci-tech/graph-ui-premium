import { act, createElement } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  FunnelChartHookProps,
  FunnelChartHookReturn,
} from '@/components/echarts/components/funnel-chart/FunnelChart.types';
import { useFunnelChart } from '@/components/echarts/components/funnel-chart/hooks/useFunnelChart';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';
import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';

vi.mock('@/components/echarts/utils/ECharts.utils', () => ({
  createEChartsOptions: vi.fn(() => ({ animation: true })),
}));
vi.mock('@/components/echarts/utils/ECharts.animation', () => ({
  applyEChartsSeriesAnimation: vi.fn((options: unknown) => options),
}));

const props: FunnelChartHookProps = {
  data: { labels: ['A'], series: [{ label: 'Sales', data: [12] }] },
};
const style = Object.fromEntries(
  [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)].map((key) => [
    key,
    '#123456',
  ]),
) as CSSProperties;

describe('useFunnelChart', () => {
  it('starts unready, resolves mounted colors and updates options and wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    let latest: FunnelChartHookReturn | undefined;
    const getResult = () => {
      if (!latest) throw new Error('Hook has not rendered');
      return latest;
    };

    const Harness = ({ attach, ...input }: FunnelChartHookProps & { attach: boolean }) => {
      const result = useFunnelChart(input);
      latest = result;
      return createElement('div', {
        ref: attach ? result.wrapperRef : undefined,
        style,
      });
    };
    const update = (input: FunnelChartHookProps, attach = true) => {
      act(() => root.render(createElement(Harness, { ...input, attach })));
    };

    try {
      update(props, false);
      expect(getResult().isReady).toBe(false);

      expect(getResult().definition).toBeUndefined();
      expect(getResult().chartOptions).toBeUndefined();
      expect(getResult().wrapperProps).toMatchObject({
        'data-testid': 'echarts-funnel-chart-test-id',
        'data-effect': 'none',
      });

      const customStyles = { wrapper: {} } as NonNullable<FunnelChartHookProps['customStyles']>;
      update({ ...props, customStyles });
      expect(getResult().isReady).toBe(true);

      expect(getResult().definition).toMatchObject({
        labels: ['A'],
        funnelChartColors: { series: CHART_COLOR_VARIABLES.map(() => '#123456') },
      });
      expect(getResult().chartOptions).toMatchObject({ animation: true });
      const pointer = {
        clientX: 45,
        clientY: 65,
        currentTarget: { getBoundingClientRect: () => ({ left: 5, top: 15 }) },
      } as unknown as Parameters<FunnelChartHookReturn['handlePointerMove']>[0];
      act(() => getResult().handlePointerMove(pointer));
      expect(getResult().crosshair.visible).toBe(false);
      expect(createEChartsOptions).toHaveBeenCalledWith(getResult().definition);
      expect(applyEChartsSeriesAnimation).toHaveBeenCalledWith({ animation: true }, undefined);

      update({
        ...props,
        customStyles,
        rendererCustomStyles: { container: {} } as NonNullable<
          FunnelChartHookProps['rendererCustomStyles']
        >,
        effect: 'bounce',
        className: 'custom-funnel',
        testId: 'custom-id',
        colors: { series: ['#abcdef'] },
        options: { boldLabels: true, boldLegends: true, showLegend: false, crosshair: true },
      });
      expect(getResult().isReady).toBe(true);
      expect(getResult().wrapperProps).toMatchObject({
        className: 'custom-funnel',
        'data-testid': 'custom-id',
        'data-effect': 'bounce',
        'data-crosshair': true,
      });

      expect(getResult().definition).toMatchObject({ funnelChartColors: { series: ['#abcdef'] } });
      expect(getResult().chartOptions).toMatchObject({ legend: { show: false } });

      act(() => getResult().handlePointerMove(pointer));
      expect(getResult().crosshair).toEqual({ x: 40, y: 50, visible: true });
      act(() => getResult().handlePointerLeave());
      expect(getResult().crosshair).toEqual({ x: 40, y: 50, visible: false });
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
