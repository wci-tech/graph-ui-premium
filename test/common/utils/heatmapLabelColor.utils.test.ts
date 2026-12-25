import { afterEach, describe, expect, it, vi } from 'vitest';

import { createHeatmapLabelColorResolver } from '@/common/utils/heatmapLabelColor.utils';

const createImageData = (data: number[]): ImageData => ({
  data: new Uint8ClampedArray(data),
  width: 1,
  height: 1,
  colorSpace: 'srgb',
});

const createContext = () => ({
  fillStyle: '',
  globalAlpha: 1,
  fillRect: vi.fn(),
  putImageData: vi.fn(),
  getImageData: vi.fn(() => createImageData([100, 150, 200, 255])),
});

const mockCanvasContext = (context: ReturnType<typeof createContext> | null) =>
  vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(context as unknown as CanvasRenderingContext2D | null);

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createHeatmapLabelColorResolver', () => {
  it('returns the original resolver when canvas context is unavailable', () => {
    mockCanvasContext(null);

    const element = document.createElement('div');
    const resolveTextColor = vi.fn(() => 'white');

    const resolver = createHeatmapLabelColorResolver(element, resolveTextColor);

    expect(resolver).toBe(resolveTextColor);
    expect(resolver('red')).toBe('white');
    expect(resolveTextColor).toHaveBeenCalledWith('red');
  });

  it('creates a canvas and resolves the default label color', () => {
    const context = createContext();
    const contextSpy = mockCanvasContext(context);

    const element = document.createElement('div');
    const resolveTextColor = vi.fn(() => 'black');

    const resolver = createHeatmapLabelColorResolver(element, resolveTextColor);

    expect(contextSpy).toHaveBeenCalledWith('2d', {
      willReadFrequently: true,
    });

    expect(resolver('red')).toBe('black');

    expect(context.getImageData).toHaveBeenCalledWith(0, 0, 1, 1);

    expect(context.putImageData).toHaveBeenCalledWith(
      expect.objectContaining({
        width: 1,
        height: 1,
      }),
      0,
      0,
    );

    expect(resolveTextColor).toHaveBeenCalledWith('rgb(100, 150, 200)');

    expect(context.globalAlpha).toBe(1);
  });

  it('applies ancestor backgrounds and native chart background', () => {
    const context = createContext();
    mockCanvasContext(context);

    const parent = document.createElement('div');
    const element = document.createElement('div');

    parent.style.backgroundColor = 'red';
    element.style.backgroundColor = 'blue';

    parent.append(element);

    const paintedColors: unknown[] = [];

    context.fillRect.mockImplementation(() => {
      paintedColors.push(context.fillStyle);
    });

    const resolveTextColor = vi.fn(() => 'white');

    const resolver = createHeatmapLabelColorResolver(element, resolveTextColor, 'green');

    expect(paintedColors).toEqual([
      'var(--wci-white)',
      getComputedStyle(parent).backgroundColor,
      getComputedStyle(element).backgroundColor,
      'green',
    ]);

    expect(resolver('yellow')).toBe('white');

    expect(paintedColors[paintedColors.length - 1]).toBe('yellow');
  });

  it('applies explicit opacity and restores global alpha', () => {
    const context = createContext();
    mockCanvasContext(context);

    const element = document.createElement('div');
    const resolveTextColor = vi.fn(() => 'white');

    const resolver = createHeatmapLabelColorResolver(element, resolveTextColor);

    const appliedOpacity: number[] = [];

    context.fillRect.mockImplementation(() => {
      appliedOpacity.push(context.globalAlpha);
    });

    expect(resolver('red', 0.5)).toBe('white');
    expect(resolver('blue', 0)).toBe('white');

    expect(appliedOpacity).toEqual([0.5, 0]);
    expect(context.globalAlpha).toBe(1);
  });

  it('caches results by fill color and opacity', () => {
    const context = createContext();
    mockCanvasContext(context);

    const element = document.createElement('div');
    const resolveTextColor = vi.fn(() => 'white');

    const resolver = createHeatmapLabelColorResolver(element, resolveTextColor);

    expect(resolver('red')).toBe('white');
    expect(resolver('red')).toBe('white');
    expect(resolver('red', 1)).toBe('white');

    expect(resolveTextColor).toHaveBeenCalledTimes(1);
    expect(context.putImageData).toHaveBeenCalledTimes(1);

    expect(resolver('red', 0.5)).toBe('white');
    expect(resolver('blue')).toBe('white');

    expect(resolveTextColor).toHaveBeenCalledTimes(3);
    expect(context.putImageData).toHaveBeenCalledTimes(3);
  });

  it('preserves cached empty string results', () => {
    const context = createContext();
    mockCanvasContext(context);

    const element = document.createElement('div');
    const resolveTextColor = vi.fn(() => '');

    const resolver = createHeatmapLabelColorResolver(element, resolveTextColor);

    expect(resolver('red')).toBe('');
    expect(resolver('red')).toBe('');

    expect(resolveTextColor).toHaveBeenCalledTimes(1);
  });

  it.each([
    {
      data: [],
      expected: 'rgb(0, 0, 0)',
    },
    {
      data: [100],
      expected: 'rgb(100, 0, 0)',
    },
    {
      data: [100, 150],
      expected: 'rgb(100, 150, 0)',
    },
    {
      data: [100, 150, 200, 255],
      expected: 'rgb(100, 150, 200)',
    },
  ])('handles missing RGB channel values', ({ data, expected }) => {
    const context = createContext();

    context.getImageData
      .mockReturnValueOnce(createImageData([255, 255, 255, 255]))
      .mockReturnValue(createImageData(data));

    mockCanvasContext(context);

    const element = document.createElement('div');
    const resolveTextColor = vi.fn(() => 'white');

    const resolver = createHeatmapLabelColorResolver(element, resolveTextColor);

    expect(resolver('red')).toBe('white');
    expect(resolveTextColor).toHaveBeenCalledWith(expected);
  });
});
