import { describe, expect, it } from 'vitest';
import { getSunburstConfig } from '@/components/echarts/components/sunburst-chart/sunburst.config';

type Definition = Parameters<typeof getSunburstConfig>[0];
const config = (extra: Record<string, unknown> = {}) =>
  getSunburstConfig({
    type: 'sunburst',
    labels: [],
    series: [{ data: [{ name: 'A', value: 1 }] }],
    ...extra,
  } as unknown as Definition);
const first = (extra: Record<string, unknown> = {}) =>
  (config(extra).series as unknown as Record<string, unknown>[])[0];
describe('getSunburstConfig', () => {
  it('builds defaults and handles missing series', () => {
    expect(first()).toMatchObject({
      name: 'Global Distribution',
      type: 'sunburst',
      sort: null,
      nodeClick: 'rootToNode',
      itemStyle: { color: '#f5456e' },
    });
    expect(config({ series: undefined }).series).toEqual([]);
    expect(first({ series: [{ name: 'Named', data: null }] })).toMatchObject({
      name: 'Named',
      data: [],
    });
  });
  it('honors explicit colors and options', () => {
    const result = config({
      series: [{ label: 'Label', color: 'red', data: [] }],
      showLabels: false,
      boldLabels: true,
      labelPosition: 'outside',
      labelRotate: 'tangential',
      radius: [10, '90%'],
      sort: 'asc',
      nodeClick: false,
      emphasisFocus: 'self',
      valueSuffix: '%',
      chartBackground: 'black',
      sunburstChartColors: {
        labelColor: 'red',
        borderColor: 'blue',
        tooltipBgColor: 'black',
        tooltipTextColor: 'white',
        tooltipAccentColor: 'green',
      },
    });
    expect(result).toMatchObject({
      backgroundColor: 'black',
      tooltip: { formatter: '{b}: <b>{c}</b>%', borderColor: 'green' },
      series: [
        {
          name: 'Label',
          radius: [10, '90%'],
          sort: 'asc',
          nodeClick: false,
          label: {
            show: false,
            fontWeight: 'bold',
            position: 'outside',
            rotate: 'tangential',
            color: 'red',
          },
        },
      ],
    });
  });
  it('validates radius, sort, click, focus and rotation', () => {
    for (const radius of [20, '80%', [0, 90]])
      expect(first({ radius })?.['radius']).toEqual(radius);
    for (const radius of [[], [null, 20], [20, null], {}, [1]])
      expect(first({ radius })?.['radius']).toEqual(first()?.['radius']);
    const sort = () => 0;
    for (const value of ['asc', 'desc', sort]) expect(first({ sort: value })?.['sort']).toBe(value);
    for (const nodeClick of [false, 'rootToNode', 'link'])
      expect(first({ nodeClick })?.['nodeClick']).toBe(nodeClick);
    for (const focus of ['none', 'self', 'series', 'ancestor', 'descendant'])
      expect(first({ emphasisFocus: focus })?.['emphasis']).toEqual({ focus });
    for (const rotate of ['radial', 'tangential', 45])
      expect(first({ labelRotate: rotate })?.['label']).toMatchObject({ rotate });
    expect(first({ labelRotate: 'bad' })?.['label']).toMatchObject({ rotate: 'radial' });
  });
  it('formats missing, short and long names', () => {
    const label = first()?.['label'] as { formatter: (p: { name?: string }) => string };
    expect(label.formatter({})).toBe('');
    expect(label.formatter({ name: 'Short' })).toBe('Short');
    expect(label.formatter({ name: '123456789012345' })).toBe('123456789012…');
  });
});
