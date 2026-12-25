import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { usePieChart } from '@/components/chartjs/components/pie-chart/hooks/usePieChart';
import type {
  PieChartHookProps,
  PieChartHookReturn,
} from '@/components/chartjs/components/pie-chart/PieChart.types';
vi.mock('@wci-tech/core-ui-premium', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@wci-tech/core-ui-premium')>();
  const theme = {};
  const contrast = () => 'white';
  return { ...actual, useTheme: () => ({ theme }), useAccessibleTextColor: () => contrast };
});
const colors = {
  series: ['red'],
  label: 'black',
  border: 'white',
  crosshair: 'black',
  tooltipBackground: 'white',
  tooltipText: 'black',
  tooltipBorder: 'gray',
};
const props: PieChartHookProps = { labels: ['A'], data: [1] };
it('handles readiness, updates and crosshair', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  let result: PieChartHookReturn | undefined;
  const Harness = ({ attach, ...input }: PieChartHookProps & { attach: boolean }) => {
    result = usePieChart(input);
    return createElement(
      'div',
      { ref: attach ? result.wrapperRef : undefined },
      createElement('canvas'),
      createElement('button', {}, 'Download'),
    );
  };
  const current = () => {
    if (!result) throw new Error('Missing hook result');
    return result;
  };
  const render = (input: PieChartHookProps & { attach: boolean }) =>
    act(() => root.render(createElement(Harness, input)));
  const spy = vi
    .spyOn(globalThis, 'getComputedStyle')
    .mockReturnValue({ getPropertyValue: () => '#123456' } as unknown as CSSStyleDeclaration);
  try {
    render({ ...props, attach: false });
    expect(current().isReady).toBe(false);
    render({
      ...props,
      attach: true,
      customStyles: { wrapper: {} } as NonNullable<PieChartHookProps['customStyles']>,
    });
    expect(current().isReady).toBe(true);
    render({
      ...props,
      attach: true,
      colors,
      options: { crosshair: true },
      effect: 'bounce',
      className: 'custom',
      testId: 'custom',
    });
    expect(current().wrapperProps).toMatchObject({
      'data-crosshair': true,
      'data-effect': 'bounce',
    });
    render({
      ...props,
      attach: true,
      options: { crosshair: true, events: [] } as PieChartHookProps['options'] & {},
    });
    expect(current().wrapperProps).toMatchObject({ 'data-crosshair': false });
    render({ ...props, attach: true, options: { crosshair: false } });
    expect(current().wrapperProps).toMatchObject({ 'data-crosshair': false });
  } finally {
    act(() => root.unmount());
    host.remove();
    spy.mockRestore();
  }
});
