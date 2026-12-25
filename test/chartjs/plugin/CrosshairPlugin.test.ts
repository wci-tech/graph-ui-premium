import { describe, it, expect, vi, afterEach } from 'vitest';
afterEach(() => vi.restoreAllMocks());
import type { Chart } from 'chart.js';
import { CrosshairPlugin } from '@/components/chartjs/plugin/CrosshairPlugin';
it('handles tooltip guards and draws configured lines', () => {
  const ctx = {
    save: vi.fn(),
    restore: vi.fn(),
    setLineDash: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
  };
  const chart = {
    ctx,
    chartArea: { top: 0, bottom: 100, left: 0, right: 100 },
    tooltip: undefined as unknown,
  };
  const draw = (options: object) =>
    CrosshairPlugin.afterDraw?.(chart as unknown as Chart, {}, options);
  draw({});
  draw({ enabled: true });
  for (const tooltip of [
    { opacity: 0 },
    { opacity: 1, caretX: NaN, caretY: 2 },
    { opacity: 1, caretX: 2, caretY: NaN },
  ]) {
    chart.tooltip = tooltip;
    draw({ enabled: true });
  }
  expect(ctx.save).not.toHaveBeenCalled();
  chart.tooltip = { opacity: 1, caretX: 10, caretY: 20 };
  draw({ enabled: true });
  expect(ctx.stroke).toHaveBeenCalledTimes(2);
  expect(ctx.setLineDash).toHaveBeenCalledWith([4, 4]);
  draw({
    enabled: true,
    color: 'red',
    lineWidth: 2,
    lineDash: [],
    showHorizontal: false,
    showVertical: false,
  });
  expect(ctx.stroke).toHaveBeenCalledTimes(2);
  expect(ctx.restore).toHaveBeenCalledTimes(2);
});
