import { afterEach, expect, it, vi } from 'vitest';

import { CHART_JS_CSS_VARIABLES } from '@/components/chartjs/utils/ChartJS.constants';
import {
  getDatasets,
  isRecord,
  getScaleOptions,
  getChartJSType,
  getCanvasCssVariable,
  createDataset,
  createChartOptions,
  createChartConfig,
  createSvgDownloadUrl,
} from '@/components/chartjs/utils/ChartJS.utils';

afterEach(() => {
  vi.restoreAllMocks();
});

it('resolves datasets, records, scales and chart aliases', () => {
  const datasets = [{ label: 'A', data: [1] }];

  expect(getDatasets({ datasets, series: [] })).toBe(datasets);
  expect(getDatasets({ series: datasets })).toBe(datasets);
  expect(getDatasets({})).toEqual([]);

  for (const value of [null, [], 1]) {
    expect(isRecord(value)).toBe(false);
  }

  expect(isRecord({})).toBe(true);

  expect(getScaleOptions(undefined, 'x')).toEqual({});
  expect(getScaleOptions({ x: 1 }, 'x')).toEqual({});
  expect(getScaleOptions({ x: { display: true } }, 'x')).toEqual({
    display: true,
  });

  expect(getChartJSType('bar-line')).toBe('bar');
  expect(getChartJSType('donut')).toBe('doughnut');
  expect(getChartJSType('heatmap')).toBe('matrix');
  expect(getChartJSType('line')).toBe('line');
});

it('merges dataset and chart options', () => {
  const canvas = document.createElement('canvas');
  const dataset = { label: 'A', data: [1] };

  canvas.style.setProperty(CHART_JS_CSS_VARIABLES.lineColor, 'red');
  canvas.style.setProperty(CHART_JS_CSS_VARIABLES.labelColor, 'blue');

  document.body.appendChild(canvas);

  try {
    expect(getCanvasCssVariable(canvas, '--missing')).toBeUndefined();

    expect(
      getCanvasCssVariable(canvas, CHART_JS_CSS_VARIABLES.lineColor),
    ).toBe('red');

    expect(
      getCanvasCssVariable(canvas, CHART_JS_CSS_VARIABLES.labelColor),
    ).toBe('blue');

    expect(createDataset(dataset, 'red')).toMatchObject({
      borderColor: 'red',
      backgroundColor: 'transparent',
    });

    expect(
      createDataset({ ...dataset, color: 'green' }),
    ).toMatchObject({
      borderColor: 'green',
    });

    expect(
      createDataset({
        ...dataset,
        borderColor: 'black',
        backgroundColor: 'white',
      }),
    ).toMatchObject({
      borderColor: 'black',
      backgroundColor: 'white',
    });

    expect(createDataset(dataset)).not.toHaveProperty('borderColor');

    expect(createChartOptions({ canvas })).toMatchObject({
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          ticks: {
            color: 'blue',
          },
        },
      },
    });

    const options = {
      animation: {
        duration: 100,
        easing: 'linear' as const,
      },
      scales: {
        x: {
          ticks: {
            color: 'green',
          },
        },
      },
    };

    expect(createChartOptions({ canvas, options })).toMatchObject(
      options,
    );

    expect(
      createChartOptions({
        canvas,
        options,
        firstDatasetAnimation: {
          duration: 200,
          easing: 'easeOutCubic',
        },
      }),
    ).toMatchObject({
      animation: {
        duration: 200,
        easing: 'easeOutCubic',
      },
    });

    expect(
      createChartOptions({
        canvas,
        options: {
          scales: {
            x: {
              ticks: false,
            },
          },
        },
      }),
    ).toMatchObject({
      scales: {
        x: {
          ticks: {
            color: 'blue',
          },
        },
      },
    });

    expect(
      createChartConfig({
        canvas,
        type: 'line',
        data: {
          labels: ['A'],
        },
        plugins: [],
        datasets: [dataset],
      }),
    ).toMatchObject({
      type: 'line',
      data: {
        labels: ['A'],
        datasets: [
          {
            borderColor: 'red',
          },
        ],
      },
    });

    expect(
      createChartConfig({
        canvas,
        type: 'line',
        data: {},
        plugins: [],
        datasets: [],
      }),
    ).toMatchObject({
      data: {
        labels: [],
        datasets: [],
      },
    });
  } finally {
    canvas.remove();
  }
});

it('creates SVG blob URL', () => {
  const canvas = document.createElement('canvas');

  vi.spyOn(canvas, 'toDataURL').mockReturnValue(
    'data:image/png;base64,abc',
  );

  const original = Object.getOwnPropertyDescriptor(
    URL,
    'createObjectURL',
  );

  const create = vi.fn(() => 'blob:test');

  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: create,
  });

  try {
    expect(createSvgDownloadUrl(canvas)).toBe('blob:test');

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'image/svg+xml',
      }),
    );
  } finally {
    if (original) {
      Object.defineProperty(URL, 'createObjectURL', original);
    } else {
      Reflect.deleteProperty(URL, 'createObjectURL');
    }
  }
});