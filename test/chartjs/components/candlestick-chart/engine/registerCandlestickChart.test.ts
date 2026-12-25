import { describe, expect, it, vi } from 'vitest';

const { register } = vi.hoisted(() => ({ register: vi.fn() }));
vi.mock('chart.js/auto', () => ({ Chart: { register } }));
vi.mock('chartjs-chart-financial', () => ({ CandlestickController: {}, CandlestickElement: {} }));
vi.mock('chartjs-adapter-date-fns', () => ({}));

import { registerCandlestickChart } from '@/components/chartjs/components/candlestick-chart/engine/registerCandlestickChart';

type Plugin = {
  afterDraw: (chart: unknown, args: unknown, options: Record<string, unknown>) => void;
};
const theme = { color: '#111', labelBackground: '#222', labelColor: '#fff' };
const chart = () => {
  const ctx = {
    save: vi.fn(),
    restore: vi.fn(),
    setLineDash: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn(() => ({ width: 20 })),
  };
  return {
    ctx,
    tooltip: { opacity: 1, caretX: 40, caretY: 50 },
    chartArea: { top: 0, bottom: 100, left: 0, right: 100 },
    scales: {
      y: { getValueForPixel: () => 12 },
      x: { getValueForPixel: () => Date.parse('2026-01-01') },
    },
  };
};

describe('registerCandlestickChart', () => {
  it('registers once and draws crosshair labels only when enabled and valid', () => {
    registerCandlestickChart();
    registerCandlestickChart();
    expect(register).toHaveBeenCalledTimes(1);
    const plugin = register.mock.calls[0]?.[2] as unknown as Plugin;
    expect(plugin).toMatchObject({ id: 'candlestickCrosshair' });
    const result = chart();
    plugin.afterDraw(result, {}, { ...theme, enabled: false });
    plugin.afterDraw(result, {}, {});
    plugin.afterDraw(result, {}, { color: '#111' });
    plugin.afterDraw(result, {}, { color: '#111', labelBackground: '#222' });
    plugin.afterDraw({ ...result, tooltip: undefined }, {}, theme);
    plugin.afterDraw({ ...result, tooltip: { ...result.tooltip, opacity: 0 } }, {}, theme);
    plugin.afterDraw({ ...result, tooltip: { ...result.tooltip, caretX: NaN } }, {}, theme);
    plugin.afterDraw({ ...result, tooltip: { ...result.tooltip, caretY: NaN } }, {}, theme);
    expect(result.ctx.save).not.toHaveBeenCalled();
    plugin.afterDraw(result, {}, theme);
    expect(result.ctx.stroke).toHaveBeenCalledTimes(2);
    expect(result.ctx.fillRect).toHaveBeenCalledTimes(2);
    expect(result.ctx.fillText).toHaveBeenCalledWith('12.00', expect.any(Number), 50);
    expect(result.ctx.restore).toHaveBeenCalledTimes(1);
    const missing = chart();
    plugin.afterDraw({ ...missing, scales: {} }, {}, theme);
    expect(missing.ctx.stroke).toHaveBeenCalledTimes(2);
    expect(missing.ctx.fillText).not.toHaveBeenCalled();
  });
});
