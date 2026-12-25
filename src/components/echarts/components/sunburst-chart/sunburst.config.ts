import { isString } from '@wci-tech/core-ui-premium';
import type { EChartsOption, SunburstSeriesOption } from 'echarts';

import type { EChartsDefinition, EChartsSeriesDefinition } from '../../ECharts.types';

import { SUNBURST_CHART_CONFIG } from './base/BaseSunburstChart.constants';

type SunburstColors = {
  readonly primaryColor?: string;
  readonly labelColor?: string;
  readonly borderColor?: string;
  readonly tooltipBgColor?: string;
  readonly tooltipTextColor?: string;
  readonly tooltipAccentColor?: string;
};

type SunburstRadius = NonNullable<SunburstSeriesOption['radius']>;
type SunburstSort = NonNullable<SunburstSeriesOption['sort']>;

type SunburstLabelFormatterParam = {
  readonly name?: string;
};

const DEFAULT_SUNBURST_COLOR = '#f5456e';

const getSeriesColor = (series: EChartsSeriesDefinition): string =>
  isString(series.color) ? series.color : DEFAULT_SUNBURST_COLOR;

const getSunburstData = (
  series: EChartsSeriesDefinition,
): NonNullable<SunburstSeriesOption['data']> => {
  const data = series.data;

  return Array.isArray(data) ? (data as unknown as NonNullable<SunburstSeriesOption['data']>) : [];
};

const truncateLabel = (value: string, maximumLength: number): string =>
  value.length <= maximumLength ? value : `${value.slice(0, Math.max(0, maximumLength - 1))}…`;

const getLabelName = (params: SunburstLabelFormatterParam): string =>
  isString(params.name) ? params.name : '';

const isRadiusValue = (value: unknown): value is string | number =>
  typeof value === 'number' || isString(value);

const getRadius = (value: unknown): SunburstRadius => {
  if (isRadiusValue(value)) return value;

  if (Array.isArray(value) && value.length === 2) {
    const [innerRadius, outerRadius] = value;

    if (isRadiusValue(innerRadius) && isRadiusValue(outerRadius)) {
      return [innerRadius, outerRadius];
    }
  }

  return SUNBURST_CHART_CONFIG.defaultRadius;
};

/** Null preserves the input order instead of falling back to ECharts' descending sort. */
const getSunburstSort = (value: unknown): SunburstSort | null => {
  if (value === 'asc' || value === 'desc') return value;

  return typeof value === 'function' ? (value as SunburstSort) : null;
};

const getNodeClick = (value: unknown): false | 'rootToNode' | 'link' =>
  value === false || value === 'rootToNode' || value === 'link' ? value : 'rootToNode';

const getEmphasisFocus = (
  value: unknown,
): 'none' | 'self' | 'series' | 'ancestor' | 'descendant' => {
  if (
    value === 'none' ||
    value === 'self' ||
    value === 'series' ||
    value === 'ancestor' ||
    value === 'descendant'
  ) {
    return value;
  }

  return 'ancestor';
};

const getLabelRotate = (value: unknown): 'radial' | 'tangential' | number =>
  value === 'radial' || value === 'tangential' || typeof value === 'number' ? value : 'radial';

/**
 * Builds native Sunburst options for arbitrary-depth hierarchies.
 *
 * Use native radius allocation instead of fixed per-depth radii so flat,
 * nested, ring-shaped and drilled-down data use the configured radius.
 * Labels and segment styles inherit the series options at every depth.
 */
export const getSunburstConfig = (definition: EChartsDefinition): EChartsOption => {
  const colors = definition['sunburstChartColors'] as SunburstColors | undefined;
  const showLabels = definition['showLabels'] !== false;
  const boldLabels = definition['boldLabels'] === true;
  const labelRotate = getLabelRotate(definition['labelRotate']);
  const labelPosition = definition['labelPosition'] === 'outside' ? 'outside' : 'inside';
  const radius = getRadius(definition['radius']);
  const sort = getSunburstSort(definition['sort']);
  const nodeClick = getNodeClick(definition['nodeClick']);
  const emphasisFocus = getEmphasisFocus(definition['emphasisFocus']);
  const valueSuffix = isString(definition['valueSuffix'])
    ? definition['valueSuffix']
    : SUNBURST_CHART_CONFIG.valueSuffix;

  const labelColor = colors?.labelColor ?? '#ffffff';
  const borderColor = colors?.borderColor ?? '#ffffff';
  const tooltipBgColor = colors?.tooltipBgColor ?? '#111827';
  const tooltipTextColor = colors?.tooltipTextColor ?? '#ffffff';

  const series: SunburstSeriesOption[] = (definition.series ?? []).map<SunburstSeriesOption>(
    (item) => ({
      name: item.label ?? item.name ?? 'Global Distribution',
      type: 'sunburst',
      data: getSunburstData(item),
      radius,
      center: ['50%', '50%'],
      // Some ECharts declarations omit the supported null and false runtime options.
      sort: sort as SunburstSort,
      nodeClick: nodeClick as NonNullable<SunburstSeriesOption['nodeClick']>,
      label: {
        show: showLabels,
        color: labelColor,
        fontSize: SUNBURST_CHART_CONFIG.labelFontSize,
        fontWeight: boldLabels ? 'bold' : 'normal',
        rotate: labelRotate,
        position: labelPosition,
        align: 'center',
        verticalAlign: 'middle',
        overflow: 'truncate',
        ellipsis: '…',
        formatter: (params: SunburstLabelFormatterParam): string =>
          truncateLabel(getLabelName(params), 13),
      },
      itemStyle: {
        color: getSeriesColor(item),
        borderColor,
        borderWidth: SUNBURST_CHART_CONFIG.borderWidth,
      },
      emphasis: { focus: emphasisFocus },
      levels: [{ label: { show: false } }],
    }),
  );

  return {
    animation: true,
    animationThreshold: SUNBURST_CHART_CONFIG.animationThreshold,
    animationDuration: SUNBURST_CHART_CONFIG.animationDuration,
    animationDurationUpdate: SUNBURST_CHART_CONFIG.animationDuration,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicOut',
    ...(isString(definition['chartBackground'])
      ? { backgroundColor: definition['chartBackground'] }
      : {}),
    tooltip: {
      trigger: 'item',
      formatter: `{b}: <b>{c}</b>${valueSuffix}`,
      backgroundColor: tooltipBgColor,
      borderColor: colors?.tooltipAccentColor ?? DEFAULT_SUNBURST_COLOR,
      borderWidth: SUNBURST_CHART_CONFIG.tooltipBorderWidth,
      textStyle: { color: tooltipTextColor },
    },
    series,
  };
};
