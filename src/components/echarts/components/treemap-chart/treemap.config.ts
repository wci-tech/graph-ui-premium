import type { EChartsOption, TreemapSeriesOption } from 'echarts';

import type { EChartsDefinition } from '@/components/echarts/ECharts.types';

import { TREEMAP_CHART_CONFIG } from './base/BaseTreemapChart.constants';
import type { TreemapChartDefinition } from './base/BaseTreemapChart.utils';

type TreemapSeriesData = NonNullable<TreemapSeriesOption['data']>;
type TreemapLevels = NonNullable<TreemapSeriesOption['levels']>;

interface TreemapTooltipParam {
  readonly name?: string;
  readonly value?: unknown;
  readonly treePathInfo?: {
    readonly name?: string;
  }[];
}

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const getValue = (value: unknown): number | undefined => {
  const result = Array.isArray(value) ? value[0] : value;
  return typeof result === 'number' && Number.isFinite(result) ? result : undefined;
};

const formatValue = (value: number, definition: TreemapChartDefinition): string =>
  definition.valueFormatter?.(value) ?? `${value.toLocaleString()}${definition.valueSuffix}`;

const getTreemapLevels = (definition: TreemapChartDefinition): TreemapLevels => [
  {
    itemStyle: {
      borderColor: definition.treemapChartColors.axisLine,
      borderWidth: definition.borderWidth,
      gapWidth: definition.spacing,
    },
    upperLabel: { show: false },
  },
];

const createSeries = (
  item: TreemapChartDefinition['series'][number],
  definition: TreemapChartDefinition,
  index: number,
): TreemapSeriesOption => {
  const colors = definition.treemapChartColors;

  return {
    id: `treemap-series-${index}`,
    name: item.label,
    type: 'treemap',
    data: item.data as TreemapSeriesData,
    left: 0,
    right: 0,
    top: 0,
    bottom: definition.showBreadcrumb ? 32 : 0,
    visibleMin: definition.visibleMin,
    ...(definition.leafDepth !== null ? { leafDepth: definition.leafDepth } : {}),
    drillDownIcon: definition.drillDownIcon,
    roam: definition.roam,
    nodeClick: definition.nodeClick,
    label: {
      show: definition.showLabels,
      formatter: (params: { name?: string; value?: unknown }) => {
        const value = getValue(params.value);
        if (value === undefined || value < definition.minimumLabelValue) return '';
        return `${params.name ?? ''}\n${formatValue(value, definition)}`;
      },
      color: item.labelColor,
      fontSize: TREEMAP_CHART_CONFIG.labelFontSize,
      fontWeight: definition.boldLabels ? 'bold' : 'normal',
      overflow: 'truncate',
    },
    upperLabel: {
      show: definition.showUpperLabels,
      height: TREEMAP_CHART_CONFIG.upperLabelHeight,
      color: definition.upperLabelColor,
      backgroundColor: colors.axisLine,
      fontWeight: definition.boldLabels ? 'bold' : 'normal',
    },
    breadcrumb: {
      show: definition.showBreadcrumb,
      bottom: TREEMAP_CHART_CONFIG.breadcrumbBottom,
      itemStyle: {
        color: item.color,
        borderColor: colors.grid,
        textStyle: {
          color: item.labelColor,
        },
      },
      emphasis: {
        itemStyle: {
          color: item.color,
        },
      },
    },
    itemStyle: {
      color: item.color,
      borderColor: colors.axisLine,
      borderWidth: definition.borderWidth,
      gapWidth: definition.spacing,
    },
    emphasis: {
      focus: 'descendant',
      upperLabel: {
        show: definition.showUpperLabels,
      },
    },
    levels: getTreemapLevels(definition),
  };
};

export const getTreemapConfig = (definition: EChartsDefinition): EChartsOption => {
  const treemapDefinition = definition as unknown as TreemapChartDefinition;
  const colors = treemapDefinition.treemapChartColors;

  if (!colors || colors.series.length === 0) return {};

  return {
    ...(treemapDefinition.chartBackground !== undefined
      ? { backgroundColor: treemapDefinition.chartBackground }
      : {}),
    animation: true,
    animationThreshold: TREEMAP_CHART_CONFIG.animationThreshold,
    animationDuration: TREEMAP_CHART_CONFIG.animationDuration,
    animationDurationUpdate: TREEMAP_CHART_CONFIG.animationDuration,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicOut',
    tooltip: {
      trigger: 'item',
      confine: true,
      backgroundColor: colors.tooltipBackground,
      borderColor: colors.tooltipBorder,
      borderWidth: 1,
      textStyle: {
        color: colors.tooltipText,
      },
      formatter: (params: unknown): string => {
        if (!isRecord(params)) return '';

        const info = params as TreemapTooltipParam;
        const value = getValue(info.value);
        const treePathInfo = Array.isArray(info.treePathInfo) ? info.treePathInfo : [];
        const path = treePathInfo
          .slice(1, -1)
          .map((item) => (typeof item.name === 'string' ? item.name : ''))
          .filter(Boolean)
          .map(escapeHtml)
          .join(' / ');
        const name = typeof info.name === 'string' ? escapeHtml(info.name) : '';

        return [
          path ? `<div style="font-size:12px;margin-bottom:4px">${path}</div>` : '',
          `<div style="font-size:14px;font-weight:700">${name}</div>`,
          treemapDefinition.showTooltipValue && value !== undefined
            ? `<div>Value: ${escapeHtml(formatValue(value, treemapDefinition))}</div>`
            : '',
        ].join('');
      },
    },
    series: treemapDefinition.series.map((item, index) =>
      createSeries(item, treemapDefinition, index),
    ),
  };
};
