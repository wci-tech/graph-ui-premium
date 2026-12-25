import { act, createElement } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  BarLineChartHookProps,
  BarLineChartHookReturn,
} from '@/components/chartjs/components/bar-line-chart/BarLineChart.types';
import { useBarLineChart } from '@/components/chartjs/components/bar-line-chart/hooks/useBarLineChart';
import { CrosshairPlugin } from '@/components/chartjs/plugin/CrosshairPlugin';
import { LegendSpacingPlugin } from '@/components/chartjs/plugin/LegendSpacingPlugin';

const props: BarLineChartHookProps = {
  labels: ['Jan'],
  data: [
    { type: 'bar', label: 'Sales', data: [12] },
    { type: 'line', label: 'Forecast', data: [8] },
  ],
};
const style = Object.fromEntries(
  [
    ...CHART_COLOR_VARIABLES,
    ...Object.values(CHART_TOKEN_VARIABLES),
    '--wci-chart-green',
    '--wci-chart-red',
  ].map((key) => [key, '#123456']),
) as CSSProperties;

describe('useBarLineChart', () => {
  it('starts unready, resolves mounted colors and updates options and wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    let latest: BarLineChartHookReturn | undefined;
    const getResult = () => {
      if (!latest) throw new Error('Hook has not rendered');
      return latest;
    };

    const Harness = ({ attach, ...input }: BarLineChartHookProps & { attach: boolean }) => {
      const result = useBarLineChart(input);
      latest = result;
      return createElement('div', {
        ref: attach ? result.wrapperRef : undefined,
        style,
      });
    };
    const update = (input: BarLineChartHookProps, attach = true) => {
      act(() => root.render(createElement(Harness, { ...input, attach })));
    };

    try {
      update(props, false);
      expect(getResult().isReady).toBe(false);

      expect(getResult().processedData).toEqual({ labels: ['Jan'], datasets: [] });
      expect(getResult().barLineOptions).toBeUndefined();
      expect(getResult().wrapperProps).toMatchObject({ 'data-testid': 'bar-line-chart-test-id' });
      expect(getResult().plugins).toHaveLength(3);
      expect(getResult().plugins.slice(0, 2)).toEqual([CrosshairPlugin, LegendSpacingPlugin]);

      const customStyles = { wrapper: {} } as NonNullable<BarLineChartHookProps['customStyles']>;
      update({ ...props, customStyles });
      expect(getResult().isReady).toBe(true);

      expect(getResult().processedData.datasets?.[0]).toMatchObject({ backgroundColor: '#123456' });
      expect(getResult().processedData.datasets?.[1]).toMatchObject({ data: [12], tension: 0.4 });
      expect(getResult().barLineOptions).toMatchObject({ responsive: true });

      update({
        ...props,
        customStyles,
        rendererCustomStyles: { container: {} } as NonNullable<
          BarLineChartHookProps['rendererCustomStyles']
        >,
        appearance: 'basic',
        showTrendPoints: false,
        effect: 'bounce',
        className: 'custom-bar',
        testId: 'custom-id',
        colors: { series: ['#abcdef'] },
        options: {
          alignLineToBars: false,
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
        'data-appearance': 'basic',
      });

      expect(getResult().processedData.datasets?.[0]).toMatchObject({
        backgroundColor: '#abcdef',
        barThickness: 20,
      });
      expect(getResult().processedData.datasets?.[1]).toMatchObject({ data: [8], tension: 0 });
      expect(getResult().barLineOptions).toMatchObject({ interaction: { mode: 'index' } });
      expect(getResult().plugins).toHaveLength(3);
      expect(getResult().plugins.slice(0, 2)).toEqual([CrosshairPlugin, LegendSpacingPlugin]);

      update({ ...props, customStyles, options: { touchBarTop: false } });
      expect(getResult().processedData.datasets?.[1]).toMatchObject({ data: [8] });
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
