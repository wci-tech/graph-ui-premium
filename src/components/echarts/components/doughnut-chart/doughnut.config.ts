import type { EChartsOption, PieSeriesOption } from 'echarts';

import { compactObject, isFinite, isString } from '@wci-tech/core-ui-premium';

import type { EChartsDefinition } from '@/components/echarts/ECharts.types';

import type { DoughnutChartOptions, DoughnutChartResolvedColors } from './DoughnutChart.types';
import { DOUGHNUT_CHART_CONFIG } from './base/BaseDoughnutChart.constants';
import type {
  DoughnutChartDefinition,
  DoughnutChartResolvedSeries,
} from './base/BaseDoughnutChart.utils';

const toNumber = (value: unknown): number => {
  const parsedValue = Number(value);

  return isFinite(parsedValue) ? parsedValue : 0;
};

const resolveRadii = (
  inner: string | number,
  outer: string | number,
  index: number,
  count: number,
): [string | number, string | number] => {
  if ((isString(outer) && !outer.endsWith('%')) || (isString(inner) && !inner.endsWith('%')))
    return [inner, outer];

  const outerIsPercent = isString(outer) && outer.endsWith('%');
  const outerValue = typeof outer === 'number' ? outer : Number.parseFloat(outer);
  const innerIsPercent = isString(inner) && inner.endsWith('%');
  const innerValue = typeof inner === 'number' ? inner : Number.parseFloat(inner);

  if (!isFinite(outerValue) || !isFinite(innerValue)) return [inner, outer];
  if (!innerIsPercent && outerIsPercent) return [inner, outer];

  const innerAbsolute = innerIsPercent ? (outerValue * innerValue) / 100 : innerValue;
  const width = (outerValue - innerAbsolute) / count;
  const ringOuter = outerValue - index * width;
  const ringInner = outerValue - (index + 1) * width;

  return outerIsPercent ? [`${ringInner}%`, `${ringOuter}%`] : [ringInner, ringOuter];
};

const resolveSeriesColor = (
  item: DoughnutChartResolvedSeries,
  index: number,
  colors: DoughnutChartResolvedColors,
): string => {
  if (item.color) {
    return item.color;
  }

  const color = colors.series[index % colors.series.length];

  if (!color) {
    throw new Error('[DoughnutChart] At least one series color is required.');
  }

  return color;
};

const createSeries = ({
  item,
  seriesIndex,
  seriesCount,
  labels,
  colors,
  options,
}: {
  readonly item: DoughnutChartResolvedSeries;
  readonly seriesIndex: number;
  readonly seriesCount: number;
  readonly labels: readonly string[];
  readonly colors: DoughnutChartResolvedColors;
  readonly options?: DoughnutChartOptions;
}): PieSeriesOption => ({
  id: `doughnut-series-${seriesIndex}`,
  name: item.label,
  type: 'pie',
  radius: resolveRadii(
    options?.innerRadius ?? DOUGHNUT_CHART_CONFIG.innerRadius,
    options?.outerRadius ?? DOUGHNUT_CHART_CONFIG.outerRadius,
    seriesIndex,
    seriesCount,
  ),
  center: [...DOUGHNUT_CHART_CONFIG.center],
  avoidLabelOverlap: true,
  animation: true,
  animationDuration: DOUGHNUT_CHART_CONFIG.animationDuration,
  animationDurationUpdate: DOUGHNUT_CHART_CONFIG.animationDuration,
  animationEasing: 'cubicOut',
  animationEasingUpdate: 'cubicOut',
  itemStyle: {
    borderRadius: DOUGHNUT_CHART_CONFIG.borderRadius,
    borderColor: colors.border,
    borderWidth: DOUGHNUT_CHART_CONFIG.borderWidth,
  },
  label: {
    show: false,
    position: 'center',
    color: colors.legendText,
  },
  emphasis: {
    label: {
      show: true,
      fontSize: DOUGHNUT_CHART_CONFIG.emphasisFontSize,
      fontWeight: 'bold',
      color: colors.legendText,
    },
  },
  labelLine: {
    show: false,
  },
  data: item.data.map((value, index) => ({
    name: labels[index] ?? '',
    value: toNumber(value),
    itemStyle: {
      color: resolveSeriesColor(item, index, colors),
    },
  })),
});

export const getDoughnutConfig = (definition: EChartsDefinition): EChartsOption => {
  const resolvedDefinition = definition as unknown as DoughnutChartDefinition;

  const {
    labels,
    series,
    doughnutChartColors: colors,
    doughnutChartOptions: options,
  } = resolvedDefinition;

  if (!colors || colors.series.length === 0 || series.length === 0) {
    return {};
  }

  return {
    animation: true,
    animationDuration: DOUGHNUT_CHART_CONFIG.animationDuration,
    animationDurationUpdate: DOUGHNUT_CHART_CONFIG.animationDuration,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicOut',
    tooltip: {
      trigger: 'item',
      formatter: '{b}: <b>{c}</b> ({d}%)',
      backgroundColor: colors.tooltipBackground,
      borderColor: colors.tooltipBorder,
      borderWidth: 1,
      textStyle: {
        color: colors.tooltipText,
      },
    },
    legend: {
      show: true,
      bottom: DOUGHNUT_CHART_CONFIG.legendBottom,
      textStyle: {
        color: colors.legendText,
        fontWeight: (options?.boldLegends ?? options?.boldLabels) ? 'bold' : 'normal',
      },
    },
    series: series.map((item, index) =>
      createSeries(
        compactObject({
          item,
          seriesIndex: index,
          seriesCount: series.length,
          labels,
          colors,
          options,
        }),
      ),
    ),
  };
};
