import { compactObject } from '@wci-tech/core-ui-premium';

import { isNumberSeriesData } from '@/common/utils/adaptersHelper.utils';
import type { EChartsEffect } from '@/components/echarts/common-effects';
import type {
  TreemapChartColors,
  TreemapChartData,
  TreemapChartDataItem,
  TreemapChartOptions,
  TreemapChartProps,
} from '@/components/echarts/components/treemap-chart/TreemapChart.types';
import type { ChartEffect, EngineRendererProps } from '@/engines/engine.types';

const TREEMAP_CHART_EFFECTS = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
] as const satisfies readonly EChartsEffect[];

const isTreemapChartEffect = (effect: ChartEffect | undefined): effect is EChartsEffect =>
  effect !== undefined && (TREEMAP_CHART_EFFECTS as readonly ChartEffect[]).includes(effect);

const resolveEffect = (effect: ChartEffect | undefined): EChartsEffect | undefined =>
  isTreemapChartEffect(effect) ? effect : undefined;

const resolveColors = (colors: EngineRendererProps['colors']): TreemapChartColors | undefined => {
  if (!colors) return undefined;
  return compactObject({
    series: colors.series ? Array.from(colors.series) : undefined,
    axisText: colors.axisText,
    axisLine: colors.axisLine,
    grid: colors.grid,
    tooltipBackground: colors.tooltipBackground,
    tooltipText: colors.tooltipText,
    tooltipBorder: colors.tooltipBorder,
  });
};

/**
 * Uses a single native series so all rectangles share the same layout.
 * Series groups become parent nodes rather than overlapping native plots.
 */
const resolveData = (
  data: EngineRendererProps['data'],
  options?: TreemapChartOptions,
): TreemapChartData => {
  const series = data.series
    .filter((item) => isNumberSeriesData(item.data))
    .map((item) => ({
      ...item,
      items: (item.data as number[]).flatMap((value, index) =>
        Number.isFinite(value) && value >= 0
          ? [
              compactObject({
                name:
                  data.labels[index] ??
                  (item.data.length === 1 ? item.label : `${item.label} ${index + 1}`),
                value,
                color: item.color,
              }),
            ]
          : [],
      ),
    }))
    .filter((item) => item.items.length > 0);

  if (!series.length) return { series: [] };

  // Preserve explicit native multi-series layouts. The shared default is one
  // plot; consumers with positional series overrides may still use separate plots.
  if (Array.isArray(options?.series) && options.series.length > 1) {
    return {
      series: series.map((item) =>
        compactObject({ label: item.label, data: item.items, color: item.color }),
      ),
    };
  }

  const grouped = series.length > 1 && series.some((item) => item.items.length > 1);
  const nodes: TreemapChartDataItem[] = grouped
    ? series.map((item) =>
        compactObject({
          name: item.label,
          value: item.items.reduce((sum, node) => sum + node.value, 0),
          children: item.items,
          color: item.color,
        }),
      )
    : series.flatMap((item) => item.items);

  return {
    series: [
      { label: series.length === 1 ? (series[0]?.label ?? 'Treemap') : 'Treemap', data: nodes },
    ],
  };
};

export const adaptEChartsTreemapProps = (props: EngineRendererProps): TreemapChartProps => {
  const {
    data,
    colors,
    effect,
    options,
    showDownload,
    downloadPlacement,
    customStyles,
    className,
    testId,
  } = props;

  return compactObject({
    data: resolveData(data, options as TreemapChartOptions | undefined),
    colors: resolveColors(colors),
    effect: resolveEffect(effect),
    options: options as TreemapChartOptions | undefined,
    showDownload,
    downloadPlacement,
    rendererCustomStyles: customStyles,
    className,
    testId,
  });
};
