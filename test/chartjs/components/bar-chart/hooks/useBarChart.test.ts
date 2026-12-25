import { act, createElement } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  BarChartHookProps,
  BarChartHookReturn,
} from '@/components/chartjs/components/bar-chart/BarChart.types';
import { useBarChart } from '@/components/chartjs/components/bar-chart/hooks/useBarChart';
import { CrosshairPlugin } from '@/components/chartjs/plugin/CrosshairPlugin';
import { LegendSpacingPlugin } from '@/components/chartjs/plugin/LegendSpacingPlugin';

const props: BarChartHookProps = { labels: ['Jan'], data: [{ label: 'Sales', data: [12] }] };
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

      expect(getResult().processedData).toEqual({ labels: ['Jan'], datasets: [] });
      expect(getResult().barOptions).toBeUndefined();
      expect(getResult().wrapperProps).toMatchObject({ 'data-testid': 'bar-chart-test-id' });
      expect(getResult().plugins).toEqual([CrosshairPlugin, LegendSpacingPlugin]);

      const customStyles = { wrapper: {} } as NonNullable<BarChartHookProps['customStyles']>;
      update({ ...props, customStyles });
      expect(getResult().isReady).toBe(true);

      expect(getResult().processedData.datasets?.[0]).toMatchObject({ backgroundColor: '#123456' });
      expect(getResult().barOptions).toMatchObject({ indexAxis: 'x' });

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

      expect(getResult().processedData.datasets?.[0]).toMatchObject({
        backgroundColor: '#abcdef',
        barThickness: 20,
      });
      expect(getResult().barOptions).toMatchObject({
        indexAxis: 'y',
        interaction: { mode: 'index' },
      });
      expect(getResult().plugins).toEqual([CrosshairPlugin, LegendSpacingPlugin]);
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
