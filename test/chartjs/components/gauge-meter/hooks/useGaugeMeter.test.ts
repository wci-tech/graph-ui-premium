import { act, createElement } from 'react';
import type { CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  GaugeMeterHookProps,
  GaugeMeterHookReturn,
} from '@/components/chartjs/components/gauge-meter/GaugeMeter.types';
import { useGaugeMeter } from '@/components/chartjs/components/gauge-meter/hooks/useGaugeMeter';

vi.mock('@wci-tech/core-ui-premium', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@wci-tech/core-ui-premium')>();
  const theme = {};
  return { ...actual, useTheme: () => ({ theme }) };
});

const props: GaugeMeterHookProps = { labels: ['A'], data: [12] };
const style = Object.fromEntries(
  [...CHART_COLOR_VARIABLES, ...Object.values(CHART_TOKEN_VARIABLES)].map((key) => [
    key,
    '#123456',
  ]),
) as CSSProperties;

describe('useGaugeMeter', () => {
  it('starts unready, resolves mounted colors and updates options and wrapper attributes', () => {
    const host = document.createElement('div');
    document.body.append(host);
    const root = createRoot(host);
    let latest: GaugeMeterHookReturn | undefined;
    const getResult = () => {
      if (!latest) throw new Error('Hook has not rendered');
      return latest;
    };

    const Harness = ({ attach, ...input }: GaugeMeterHookProps & { attach: boolean }) => {
      const result = useGaugeMeter(input);
      latest = result;
      return createElement('div', {
        ref: attach ? result.wrapperRef : undefined,
        style,
      });
    };
    const update = (input: GaugeMeterHookProps, attach = true) => {
      act(() => root.render(createElement(Harness, { ...input, attach })));
    };

    try {
      update(props, false);
      expect(getResult().isReady).toBe(false);

      expect(getResult().processedData).toEqual({ labels: ['A'], datasets: [] });
      expect(getResult().gaugeOptions).toBeUndefined();
      const plugins = getResult().plugins;
      const draw = plugins[0]?.afterDatasetsDraw as unknown as (chart: unknown) => void;
      draw({});
      expect(getResult().resolvedColors).toBeUndefined();
      expect(getResult().wrapperProps).toMatchObject({ 'data-testid': 'gauge-meter-test-id' });

      const customStyles = { wrapper: {} } as NonNullable<GaugeMeterHookProps['customStyles']>;
      update({ ...props, customStyles });
      expect(getResult().isReady).toBe(true);

      expect(getResult().processedData.datasets?.[0]).toMatchObject({
        backgroundColor: ['#123456'],
      });
      expect(getResult().gaugeOptions).toMatchObject({ responsive: true });

      update({
        ...props,
        customStyles,
        rendererCustomStyles: { container: {} } as NonNullable<
          GaugeMeterHookProps['rendererCustomStyles']
        >,
        effect: 'bounce',
        className: 'custom-gauge',
        testId: 'custom-id',
        colors: { series: ['#abcdef'] },
        options: { value: 5, label: 'Custom score', max: 20 },
      });
      expect(getResult().isReady).toBe(true);
      expect(getResult().wrapperProps).toMatchObject({
        className: 'custom-gauge',
        'data-testid': 'custom-id',
        'data-effect': 'bounce',
      });

      expect(getResult().processedData.datasets?.[0]).toMatchObject({
        backgroundColor: ['#abcdef'],
      });
      expect(getResult().gaugeOptions).toMatchObject({ responsive: true });
      expect(getResult().resolvedValue).toBe(5);
      expect(getResult().plugins).toBe(plugins);
      const callback = (
        getResult().gaugeOptions as unknown as {
          plugins: { tooltip: { callbacks: { label: () => string } } };
        }
      ).plugins.tooltip.callbacks.label;
      expect(callback()).toBe('Custom score: 5');
      draw({ getDatasetMeta: () => ({ data: [] }) });
      update({ labels: [], data: [], customStyles, value: 0 });
      const emptyCallback = (
        getResult().gaugeOptions as unknown as {
          plugins: { tooltip: { callbacks: { label: () => string } } };
        }
      ).plugins.tooltip.callbacks.label;
      expect(emptyCallback()).toBe('Score: 0');
    } finally {
      act(() => root.unmount());
      host.remove();
    }
  });
});
