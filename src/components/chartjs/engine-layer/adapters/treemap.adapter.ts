import { compactObject } from '@wci-tech/core-ui-premium';

import { isNumberSeriesData } from '@/common/utils/adaptersHelper.utils';
import type { ChartJSEffect } from '@/components/chartjs/common-effects';
import type {
  TreemapChartColors,
  TreemapChartItem,
  TreemapChartOptions,
  TreemapChartProps,
} from '@/components/chartjs/components/treemap-chart/TreemapChart.types';
import type { ChartEffect, EngineRendererProps } from '@/engines/engine.types';

const TREEMAP_CHART_EFFECTS = [
  'none',
  'bounce',
  'wobble',
  'elastic',
  'progressive-trace',
  'elastic-glide',
  'staggered-reveal',
] as const satisfies readonly ChartJSEffect[];

const isTreemapChartEffect = (effect: ChartEffect | undefined): effect is ChartJSEffect =>
  effect !== undefined && (TREEMAP_CHART_EFFECTS as readonly ChartEffect[]).includes(effect);

const resolveEffect = (effect: ChartEffect | undefined): ChartJSEffect | undefined =>
  isTreemapChartEffect(effect) ? effect : undefined;

/**
 * Normalizes numeric series into one treemap. Multiple series with several
 * values retain their group relationship; single-value series are leaf nodes.
 */
const resolveData = (data: EngineRendererProps['data']): TreemapChartItem[] => {
  const series = data.series
    .filter((item) => isNumberSeriesData(item.data))
    .map((item) => ({
      ...item,
      items: (item.data as number[]).flatMap((value, index) =>
        Number.isFinite(value) && value >= 0
          ? [
              compactObject({
                label:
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

  const grouped = series.length > 1 && series.some((item) => item.items.length > 1);

  return series.flatMap((item) =>
    item.items.map((node) =>
      compactObject({
        ...node,
        group: grouped ? item.label : undefined,
      }),
    ),
  );
};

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

export const adaptChartJSTreemapProps = (props: EngineRendererProps): TreemapChartProps => {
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
    data: resolveData(data),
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
