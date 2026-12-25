import { act, createElement } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  BubbleChartHookProps,
  BubbleChartHookReturn,
} from '@/components/echarts/components/bubble-chart/BubbleChart.types';
import { useBubbleChart } from '@/components/echarts/components/bubble-chart/hooks/useBubbleChart';
import { createEChartsOptions } from '@/components/echarts/utils/ECharts.utils';
import { applyEChartsSeriesAnimation } from '@/components/echarts/utils/ECharts.animation';

vi.mock('@/components/echarts/utils/ECharts.utils', () => ({
  createEChartsOptions: vi.fn(() => ({ animation: true })),
}));
vi.mock('@/components/echarts/utils/ECharts.animation', () => ({
  applyEChartsSeriesAnimation: vi.fn((options: unknown) => options),
}));

const props: BubbleChartHookProps = { data: { series: [{ label: 'Sales', data: [[1, 2, 3]] }] } };
const style = Object.fromEntries(
  [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)].map((key) => [
    key,
    '#123456',
  ]),
) as CSSProperties;

describe('useBubbleChart', () => {
  it('starts unready, resolves mounted colors and updates options and wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    let latest: BubbleChartHookReturn | undefined;
    const getResult = () => {
      if (!latest) throw new Error('Hook has not rendered');
      return latest;
    };

    const Harness = ({ attach, ...input }: BubbleChartHookProps & { attach: boolean }) => {
      const result = useBubbleChart(input);
      latest = result;
      return createElement('div', {
        ref: attach ? result.wrapperRef : undefined,
        style,
      });
    };
    const update = (input: BubbleChartHookProps, attach = true) => {
      act(() => root.render(createElement(Harness, { ...input, attach })));
    };

    try {
      update(props, false);
      expect(getResult().isReady).toBe(false);

      expect(getResult().definition).toBeUndefined();
      expect(getResult().chartOptions).toBeUndefined();
      expect(getResult().wrapperProps).toMatchObject({
        'data-testid': 'echarts-bubble-chart-test-id',
        'data-effect': 'none',
        'data-crosshair': false,
      });

      const customStyles = { wrapper: {} } as NonNullable<BubbleChartHookProps['customStyles']>;
      update({ ...props, customStyles });
      expect(getResult().isReady).toBe(true);

      expect(getResult().definition).toMatchObject({
        sizeMultiplier: 5,
        series: [{ color: '#123456' }],
      });
      expect(getResult().chartOptions).toMatchObject({ animation: true });
      expect(createEChartsOptions).toHaveBeenCalledWith(getResult().definition);
      expect(applyEChartsSeriesAnimation).toHaveBeenCalledWith({ animation: true }, undefined);

      update({
        ...props,
        customStyles,
        rendererCustomStyles: { container: {} } as NonNullable<
          BubbleChartHookProps['rendererCustomStyles']
        >,
        effect: 'bounce',
        className: 'custom-bubble',
        testId: 'custom-id',
        colors: { series: ['#abcdef'] },
        options: { sizeMultiplier: 7, boldLabels: true, boldLegends: true, crosshair: true },
      });
      expect(getResult().isReady).toBe(true);
      expect(getResult().wrapperProps).toMatchObject({
        className: 'custom-bubble',
        'data-testid': 'custom-id',
        'data-effect': 'bounce',
        'data-crosshair': true,
      });

      expect(getResult().definition).toMatchObject({
        sizeMultiplier: 7,
        series: [{ color: '#abcdef' }],
      });
      expect(getResult().chartOptions).toMatchObject({ tooltip: { trigger: 'axis' } });

      update({ customStyles, series: [{ label: 'Alias', data: [[1, 2, 3]] }], sizeMultiplier: 4 });
      expect(getResult().definition).toMatchObject({
        sizeMultiplier: 4,
        series: [{ label: 'Alias' }],
      });
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
