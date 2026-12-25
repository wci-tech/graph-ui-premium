import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useScatterLineChart } from '@/components/echarts/components/scatter-line-chart/hooks/useScatterLineChart';
import type {
  ScatterLineChartHookProps,
  ScatterLineChartHookReturn,
} from '@/components/echarts/components/scatter-line-chart/ScatterLineChart.types';
vi.mock('@wci-tech/core-ui-premium', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@wci-tech/core-ui-premium')>();
  const theme = {};
  return { ...actual, useTheme: () => ({ theme }) };
});
const props: ScatterLineChartHookProps = { data: { series: [{ label: 'A', data: [[1, 2]] }] } };
it('handles readiness and updates', () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  let result: ScatterLineChartHookReturn | undefined;
  const Harness = ({ attach, ...input }: ScatterLineChartHookProps & { attach: boolean }) => {
    result = useScatterLineChart(input);
    return createElement('div', { ref: attach ? result.wrapperRef : undefined });
  };
  const current = () => {
    if (!result) throw new Error('Missing hook result');
    return result;
  };
  const render = (input: ScatterLineChartHookProps & { attach: boolean }) =>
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
      customStyles: { wrapper: {} } as NonNullable<ScatterLineChartHookProps['customStyles']>,
    });
    expect(current().isReady).toBe(true);
    render({
      ...props,
      attach: true,
      options: { crosshair: true },
      effect: 'bounce',
      className: 'custom',
      testId: 'custom',
    });
    expect(current().wrapperProps).toMatchObject({
      'data-crosshair': true,
      'data-effect': 'bounce',
    });
    render({ ...props, attach: true, options: { crosshair: false, animation: false } });
    expect(current().wrapperProps).toMatchObject({ 'data-crosshair': false });
  } finally {
    act(() => root.unmount());
    host.remove();
    spy.mockRestore();
  }
});
