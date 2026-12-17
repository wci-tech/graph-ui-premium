import { isFinite, toNumber } from '@wci-tech/core-ui-premium';
import type { BarSeriesOption, CandlestickSeriesOption, EChartsOption } from 'echarts';

import type { EChartsDefinition } from '@/components/echarts/ECharts.types';

import type {
  CandlestickChartOptions,
  CandlestickChartPoint,
  CandlestickChartResolvedColors,
} from './CandlestickChart.types';
import { CANDLESTICK_CHART_CONFIG } from './base/BaseCandlestickChart.constants';

type CandlestickValue = [open: number, close: number, low: number, high: number];

interface CandlestickDefinition {
  readonly labels: string[];
  readonly series: ReadonlyArray<CandlestickChartPoint>;
  readonly timeUnit?: CandlestickChartOptions['timeUnit'];
  readonly candlestickChartColors: CandlestickChartResolvedColors;
}

const toCandlestickValue = (point: CandlestickChartPoint): CandlestickValue => [
  toNumber(point.o, NaN),
  toNumber(point.c, NaN),
  toNumber(point.l, NaN),
  toNumber(point.h, NaN),
];

const createCandlestickSeries = (
  data: ReadonlyArray<CandlestickChartPoint>,
  colors: CandlestickChartResolvedColors,
): CandlestickSeriesOption => ({
  name: 'OHLC',
  type: 'candlestick',
  z: 3,
  data: data.map(toCandlestickValue),
  itemStyle: {
    color: colors.up,
    color0: colors.down,
    borderColor: colors.up,
    borderColor0: colors.down,
    borderColorDoji: colors.unchanged,
  },
});

const createVolumeSeries = (
  data: ReadonlyArray<CandlestickChartPoint>,
  colors: CandlestickChartResolvedColors,
): BarSeriesOption => ({
  name: 'Volume',
  type: 'bar',
  z: 1,
  xAxisIndex: 1,
  yAxisIndex: 1,
  barWidth: CANDLESTICK_CHART_CONFIG.volumeBarWidth,
  data: data.map((point) => {
    const open = toNumber(point.o, NaN);
    const close = toNumber(point.c, NaN);

    return {
      value: toNumber(point.v, NaN),
      itemStyle: {
        color: close > open ? colors.volumeUp : close < open ? colors.volumeDown : colors.unchanged,
      },
    };
  }),
});

const getVolumeScaleMax = (data: ReadonlyArray<CandlestickChartPoint>): number => {
  const maxVolume = Math.max(...data.map((point) => toNumber(point.v, NaN)));
  const resolvedMax = isFinite(maxVolume) && maxVolume > 0 ? maxVolume : 1;

  return resolvedMax * CANDLESTICK_CHART_CONFIG.volumeScaleMultiplier;
};

const getDateLabelFormatter = (
  labels: string[],
  series: ReadonlyArray<CandlestickChartPoint>,
  unit: NonNullable<CandlestickChartOptions['timeUnit']>,
) => {
  const format = new Intl.DateTimeFormat(
    undefined,
    unit === 'year'
      ? { year: 'numeric' }
      : unit === 'month'
        ? { month: 'short', year: 'numeric' }
        : { month: 'short', day: 'numeric' },
  );
  const getUnitKey = (date: Date): string => {
    const year = date.getFullYear();
    const month = date.getMonth();

    switch (unit) {
      case 'year':
        return String(year);
      case 'quarter':
        return `${year}-${Math.floor(month / 3)}`;
      case 'month':
        return `${year}-${month}`;
      case 'week': {
        const start = new Date(year, month, date.getDate() - ((date.getDay() + 6) % 7));
        return start.toDateString();
      }
      default:
        return date.toDateString();
    }
  };

  let previousKey: string | undefined;
  const formattedLabels = labels.map((label, index) => {
    const point = series[index];

    if (!point) {
      return label;
    }

    const timestamp = point.t instanceof Date ? point.t : new Date(point.t);
    const defaultLabel = point.t instanceof Date ? String(point.t.toJSON()) : String(point.t);

    if (label !== defaultLabel || !isFinite(timestamp.getTime())) {
      return label;
    }

    const key = getUnitKey(timestamp);
    const show = unit === 'day' || previousKey !== key;
    previousKey = key;

    if (!show) {
      return '';
    }

    return unit === 'quarter'
      ? `Q${Math.floor(timestamp.getMonth() / 3) + 1} ${timestamp.getFullYear()}`
      : format.format(timestamp);
  });

  return (value: string, index: number): string => formattedLabels[index] ?? value;
};

export const getCandlestickConfig = (definition: EChartsDefinition): EChartsOption => {
  const resolvedDefinition = definition as unknown as CandlestickDefinition;

  const { labels, series, timeUnit = 'day', candlestickChartColors: colors } = resolvedDefinition;

  if (!colors || series.length === 0) {
    return {};
  }

  return {
    legend: {
      show: false,
      top: CANDLESTICK_CHART_CONFIG.legendTop,
      itemGap: CANDLESTICK_CHART_CONFIG.legendItemGap,
      textStyle: {
        color: colors.axisText,
      },
    },
    grid: {
      ...CANDLESTICK_CHART_CONFIG.grid,
      containLabel: true,
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: colors.tooltipBackground,
      borderColor: colors.tooltipBorder,
      borderWidth: 1,
      textStyle: {
        color: colors.tooltipText,
      },
      axisPointer: {
        type: 'cross',
        lineStyle: {
          color: colors.crosshair,
          type: 'dashed',
        },
        label: {
          backgroundColor: colors.crosshairLabelBackground,
          color: colors.crosshairLabelText,
        },
        crossStyle: {
          color: colors.crosshair,
          type: 'dashed',
        },
      },
    },
    axisPointer: {
      link: [{ xAxisIndex: 'all' }],
      label: {
        backgroundColor: colors.crosshairLabelBackground,
        color: colors.crosshairLabelText,
      },
    },
    xAxis: [
      {
        type: 'category',
        data: labels,
        boundaryGap: true,
        axisLabel: {
          color: colors.axisText,
          hideOverlap: true,
          ...(timeUnit !== 'day' ? { interval: 0 } : {}),
          formatter: getDateLabelFormatter(labels, series, timeUnit),
        },
        axisLine: {
          show: true,
          lineStyle: {
            color: colors.axisLine,
          },
        },
        axisTick: {
          lineStyle: {
            color: colors.axisLine,
          },
        },
        splitLine: {
          show: true,
          lineStyle: {
            color: colors.grid,
          },
        },
      },
      {
        type: 'category',
        gridIndex: 0,
        data: labels,
        boundaryGap: true,
        axisLabel: {
          show: false,
          color: colors.axisText,
        },
        axisPointer: {
          label: { show: false },
        },
        axisLine: {
          show: false,
          lineStyle: {
            color: colors.axisLine,
          },
        },
        axisTick: {
          show: false,
        },
        splitLine: {
          show: false,
        },
      },
    ],
    yAxis: [
      {
        type: 'value',
        scale: true,
        position: 'right',
        axisLabel: {
          color: colors.axisText,
        },
        axisLine: {
          show: true,
          lineStyle: {
            color: colors.axisLine,
          },
        },
        splitLine: {
          show: true,
          lineStyle: {
            color: colors.grid,
          },
        },
      },
      {
        type: 'value',
        gridIndex: 0,
        position: 'right',
        min: 0,
        max: getVolumeScaleMax(series),
        axisLabel: {
          show: false,
        },
        axisLine: {
          show: false,
        },
        axisTick: {
          show: false,
        },
        splitLine: {
          show: false,
        },
      },
    ],
    series: [createCandlestickSeries(series, colors), createVolumeSeries(series, colors)],
  };
};
