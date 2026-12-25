import { act, createElement } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  FunnelChartHookProps,
  FunnelChartHookReturn,
} from '@/components/chartjs/components/funnel-chart/FunnelChart.types';
import { useFunnelChart } from '@/components/chartjs/components/funnel-chart/hooks/useFunnelChart';

const props: FunnelChartHookProps = { labels: ['A'], data: [12] };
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

      expect(getResult().processedData).toEqual({ labels: ['A'], datasets: [] });
      expect(getResult().funnelOptions).toBeUndefined();
      expect(getResult().plugins).toHaveLength(1);
      expect(getResult().wrapperProps).toMatchObject({ 'data-testid': 'funnel-chart-test-id' });

      const customStyles = { wrapper: {} } as NonNullable<FunnelChartHookProps['customStyles']>;
      update({ ...props, customStyles });
      expect(getResult().isReady).toBe(true);

      expect(getResult().processedData.datasets?.[0]).toMatchObject({
        backgroundColor: ['#123456'],
      });
      expect(getResult().funnelOptions).toMatchObject({ responsive: true });
      expect(getResult().plugins).toHaveLength(2);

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

      expect(getResult().processedData.datasets?.[0]).toMatchObject({
        backgroundColor: ['#abcdef'],
      });
      expect(getResult().funnelOptions).toMatchObject({ plugins: { legend: { display: false } } });
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
