import type { ScriptableContext, TooltipItem } from 'chart.js';
import type { TreemapDataPoint } from 'chartjs-chart-treemap';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type { ChartJSData, ChartJSOptions } from '@/components/chartjs/ChartJS.types';

import type {
  TreemapChartColors,
  TreemapChartItem,
  TreemapChartOptions,
  TreemapChartResolvedColors,
} from '../TreemapChart.types';

import { TREEMAP_CHART_CONFIG } from './BaseTreemapChart.constants';

interface TreemapSourceItem {
  readonly label: string;
  readonly value: number;
  readonly groupName?: string;
  readonly color?: string;
  readonly paletteIndex: number;
  readonly leafKey: string;
}

type TreemapContext = ScriptableContext<'treemap'> & {
  readonly raw?: TreemapDataPoint;
};

type TreemapLabelContext = TreemapContext & {
  readonly type?: string;
};

interface TreemapDataset {
  readonly type: 'treemap';
  readonly label: string;
  readonly data: TreemapDataPoint[];
  readonly tree: TreemapSourceItem[];
  readonly key: 'value';
  readonly groups?: ['groupName', 'leafKey'];
  readonly spacing: number;
  readonly borderWidth: number;
  readonly borderRadius: number;
  readonly borderColor: string;
  readonly captions: {
    readonly display: boolean;
    readonly color: (context: TreemapContext) => string;
    readonly align: 'center';
    readonly font: {
      readonly size: number;
      readonly weight: 'normal' | 'bold';
    };
    readonly formatter: (context: TreemapContext) => string;
  };
  readonly backgroundColor: (context: TreemapContext) => string;
  readonly hoverBackgroundColor: (context: TreemapContext) => string;
  readonly labels: {
    readonly display: boolean;
    readonly align: 'center';
    readonly position: 'middle';
    readonly overflow: 'fit';
    readonly color: (context: TreemapContext) => string;
    readonly padding: number;
    readonly font: [
      {
        readonly size: number;
        readonly weight: 'normal' | 'bold';
      },
      {
        readonly size: number;
        readonly weight: 'normal' | 'bold';
      },
    ];
    readonly formatter: (context: TreemapLabelContext) => string[];
  };
}

interface TreemapDataParams {
  readonly data: TreemapChartItem[];
  readonly colors: TreemapChartResolvedColors;
  readonly rootElement: HTMLElement;
  readonly resolveLabelColor: (fill: string) => string;
  readonly options?: TreemapChartOptions;
}

interface TreemapOptionsParams {
  readonly data: TreemapChartItem[];
  readonly rootElement: HTMLElement;
  readonly colors: TreemapChartResolvedColors;
  readonly options?: TreemapChartOptions;
}

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const getRecordConfig = (
  source: Record<string, unknown> | undefined,
  key: string,
): Record<string, unknown> => {
  const value = source?.[key];
  return isRecord(value) ? value : {};
};

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = styles.getPropertyValue(variableName).trim();

  if (!value) {
    throw new Error(`[TreemapChart] Missing required CSS variable "${variableName}".`);
  }

  return value;
};

const resolveColor = (styles: CSSStyleDeclaration, color: string): string => {
  const normalizedColor = color.trim();
  const match = normalizedColor.match(CSS_VARIABLE_PATTERN);

  if (!match) return normalizedColor;

  const variableName = match[1];

  if (!variableName) return normalizedColor;

  const resolvedColor = styles.getPropertyValue(variableName).trim();

  if (resolvedColor) return resolveColor(styles, resolvedColor);

  const fallback = match[2]?.trim();

  if (fallback) return resolveColor(styles, fallback);

  throw new Error(`[TreemapChart] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

export const resolveTreemapChartColors = (
  element: HTMLElement,
  colors?: TreemapChartColors,
): TreemapChartResolvedColors => {
  const styles = getComputedStyle(element);

  const series =
    colors?.series && colors.series.length > 0
      ? colors.series.map((color) => resolveColor(styles, color))
      : resolveDefaultSeriesColors(styles);

  return {
    series,
    axisText: colors?.axisText
      ? resolveColor(styles, colors.axisText)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.axisText)),
    axisLine: colors?.axisLine
      ? resolveColor(styles, colors.axisLine)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.axisLine)),
    grid: colors?.grid
      ? resolveColor(styles, colors.grid)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.grid)),
    tooltipBackground: colors?.tooltipBackground
      ? resolveColor(styles, colors.tooltipBackground)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.tooltipBackground)),
    tooltipText: colors?.tooltipText
      ? resolveColor(styles, colors.tooltipText)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.tooltipText)),
    tooltipBorder: colors?.tooltipBorder
      ? resolveColor(styles, colors.tooltipBorder)
      : resolveColor(styles, resolveCssVariable(styles, CHART_TOKEN_VARIABLES.tooltipBorder)),
  };
};

const getDatasetRawItem = (context: TreemapContext): unknown => {
  const dataset = context.dataset;

  if (!dataset || !Array.isArray(dataset.data)) return undefined;

  return dataset.data[context.dataIndex];
};

const getContextRawItem = (context: TreemapContext): unknown => {
  if (isRecord(context.raw)) return context.raw;

  return getDatasetRawItem(context);
};

interface TreemapNode {
  readonly source?: TreemapSourceItem;
  readonly isGroup: boolean;
}

type TreemapNodeResolver = (raw: unknown) => TreemapNode;

const getContextIndex = (context: TreemapContext): number =>
  typeof context.dataIndex === 'number' && context.dataIndex >= 0 ? context.dataIndex : 0;

const getTreemapColor = (
  context: TreemapContext,
  resolveNode: TreemapNodeResolver,
  colors: TreemapChartResolvedColors,
  styles: CSSStyleDeclaration,
): string => {
  const { source } = resolveNode(getContextRawItem(context));

  if (source?.color) return resolveColor(styles, source.color);

  const paletteIndex = source?.paletteIndex ?? getContextIndex(context);
  const color = colors.series[paletteIndex % colors.series.length];

  if (!color) {
    throw new Error('[TreemapChart] At least one series color is required.');
  }

  return color;
};

const getTreemapValue = (raw: unknown, node: TreemapNode): number | undefined => {
  if (isRecord(raw) && typeof raw['v'] === 'number') {
    return raw['v'];
  }

  return node.isGroup ? undefined : node.source?.value;
};

const getTreemapLabel = ({ source, isGroup }: TreemapNode): string | undefined =>
  isGroup ? source?.groupName : source?.label;

const formatValue = (value: number, options?: TreemapChartOptions): string =>
  options?.valueFormatter?.(value) ?? `${value.toLocaleString()}${options?.valueSuffix ?? ''}`;

const hasGroups = (data: TreemapSourceItem[]): boolean =>
  data.some((item) => typeof item.groupName === 'string' && item.groupName.trim().length > 0);

const createTreemapSource = (data: TreemapChartItem[]): TreemapSourceItem[] => {
  const groups = Array.from(
    new Set(
      data
        .map((item) => item.group)
        .filter((group): group is string => typeof group === 'string' && group.length > 0),
    ),
  );

  return data
    .filter((item) => Number.isFinite(item.value) && item.value >= 0)
    .map((item, index) => ({
      label: item.label,
      value: item.value,
      paletteIndex: item.group ? groups.indexOf(item.group) : index,
      leafKey: `leaf-${index}`,
      ...(item.group ? { groupName: item.group } : {}),
      ...(item.color ? { color: item.color } : {}),
    }));
};

/**
 * Native treemap rectangles may contain aggregated records instead of the
 * original rows. Resolve their generated keys against the source data,
 * independently of native layout order and Chart.js dataset option proxies.
 */
const createTreemapNodeResolver = (data: TreemapSourceItem[]): TreemapNodeResolver => {
  const byLeafKey = new Map(data.map((item) => [item.leafKey, item] as const));

  const byGroup = new Map<string, TreemapSourceItem>();

  for (const item of data) {
    if (item.groupName && !byGroup.has(item.groupName)) {
      byGroup.set(item.groupName, item);
    }
  }

  const find = (
    lookup: ReadonlyMap<string, TreemapSourceItem>,
    ...keys: unknown[]
  ): TreemapSourceItem | undefined => {
    for (const key of keys) {
      if (typeof key !== 'string') continue;

      const item = lookup.get(key);

      if (item) return item;
    }

    return undefined;
  };

  // Grouped native records can retain the original rows under children.
  const findChild = (value: unknown): TreemapSourceItem | undefined => {
    if (Array.isArray(value)) {
      for (const child of value) {
        const item = findChild(child);

        if (item) return item;
      }

      return undefined;
    }

    if (!isRecord(value)) return undefined;

    return find(byLeafKey, value['leafKey']) ?? findChild(value['children']);
  };

  return (rawValue): TreemapNode => {
    if (!isRecord(rawValue)) {
      return { isGroup: false };
    }

    const nativeData = rawValue['_data'];
    const record = isRecord(nativeData) ? nativeData : {};
    const groupKey = rawValue['g'];

    const leaf = find(byLeafKey, record['leafKey'], groupKey, record['label']);

    const group = find(byGroup, record['groupName'], record['label'], groupKey);

    const isGroup =
      rawValue['isLeaf'] === false ||
      (rawValue['isLeaf'] !== true &&
        byGroup.size > 0 &&
        (rawValue['l'] === 0 ||
          (rawValue['l'] === undefined && group !== undefined && leaf === undefined)));

    if (isGroup) {
      const child = findChild(nativeData);
      const source = find(byGroup, child?.groupName) ?? group;

      return {
        isGroup: true,
        ...(source ? { source } : {}),
      };
    }

    const source = leaf ?? findChild(nativeData);

    return {
      isGroup: false,
      ...(source ? { source } : {}),
    };
  };
};

const getLabelText = (
  context: TreemapLabelContext,
  resolveNode: TreemapNodeResolver,
  minimumLabelValue: number,
  options?: TreemapChartOptions,
): string[] => {
  if (context.type !== undefined && context.type !== 'data') {
    return [];
  }

  const raw = getContextRawItem(context);
  const node = resolveNode(raw);
  const value = getTreemapValue(raw, node);

  if (!node.source || node.isGroup || value === undefined || value < minimumLabelValue) {
    return [];
  }

  return [node.source.label, formatValue(value, options)];
};

export const createTreemapChartData = ({
  data,
  colors,
  rootElement,
  resolveLabelColor,
  options,
}: TreemapDataParams): ChartJSData => {
  const styles = getComputedStyle(rootElement);

  const minimumLabelValue = options?.minimumLabelValue ?? TREEMAP_CHART_CONFIG.minimumLabelValue;

  const sourceData = createTreemapSource(data);

  if (!sourceData.some((item) => item.value > 0)) {
    return { datasets: [] };
  }

  const resolveNode = createTreemapNodeResolver(sourceData);

  const dataset: TreemapDataset = {
    type: 'treemap',
    label: 'Treemap',
    data: [],
    tree: sourceData,
    key: 'value',

    // The native plugin reserves 'group' for its own metadata.
    ...(hasGroups(sourceData) ? { groups: ['groupName', 'leafKey'] } : {}),

    spacing: options?.spacing ?? TREEMAP_CHART_CONFIG.spacing,
    borderWidth: options?.borderWidth ?? TREEMAP_CHART_CONFIG.borderWidth,
    borderRadius: options?.borderRadius ?? TREEMAP_CHART_CONFIG.borderRadius,
    borderColor: colors.axisLine,

    captions: {
      display: options?.showDataLabels ?? options?.showLabels ?? true,
      align: 'center',
      color: (context) => resolveLabelColor(getTreemapColor(context, resolveNode, colors, styles)),
      font: {
        size: TREEMAP_CHART_CONFIG.labelFontSize,
        weight: options?.boldLabels ? 'bold' : 'normal',
      },
      formatter: (context) => {
        const node = resolveNode(getContextRawItem(context));

        return node.isGroup ? (node.source?.groupName ?? '') : '';
      },
    },

    backgroundColor: (context) => getTreemapColor(context, resolveNode, colors, styles),

    hoverBackgroundColor: (context) => getTreemapColor(context, resolveNode, colors, styles),

    labels: {
      display: options?.showDataLabels ?? options?.showLabels ?? true,
      align: 'center',
      position: 'middle',
      overflow: 'fit',
      color: (context) => resolveLabelColor(getTreemapColor(context, resolveNode, colors, styles)),
      padding: TREEMAP_CHART_CONFIG.labelPadding,

      font: [
        {
          size: TREEMAP_CHART_CONFIG.labelFontSize,
          weight: options?.boldLabels ? 'bold' : 'normal',
        },
        {
          size: TREEMAP_CHART_CONFIG.valueFontSize,
          weight: 'normal',
        },
      ],

      formatter: (context) => getLabelText(context, resolveNode, minimumLabelValue, options),
    },
  };

  return {
    datasets: [dataset],
  } as unknown as ChartJSData;
};

export const createTreemapChartOptions = ({
  data,
  options,
  colors,
  rootElement,
}: TreemapOptionsParams): ChartJSOptions => {
  const resolveNode = createTreemapNodeResolver(createTreemapSource(data));

  const optionRecord: Record<string, unknown> | undefined = isRecord(options) ? options : undefined;

  const styles = getComputedStyle(rootElement);

  const layoutConfig = getRecordConfig(optionRecord, 'layout');
  const animationConfig = getRecordConfig(optionRecord, 'animation');
  const pluginOptions = getRecordConfig(optionRecord, 'plugins');

  const legendConfig = getRecordConfig(pluginOptions, 'legend');
  const legendLabelsConfig = getRecordConfig(legendConfig, 'labels');
  const legendFontConfig = getRecordConfig(legendLabelsConfig, 'font');

  const tooltipConfig = getRecordConfig(pluginOptions, 'tooltip');
  const tooltipCallbacksConfig = getRecordConfig(tooltipConfig, 'callbacks');

  const datalabelsConfig = getRecordConfig(pluginOptions, 'datalabels');

  const {
    spacing: _spacing,
    borderWidth: _borderWidth,
    borderRadius: _borderRadius,
    showLabels: _showLabels,
    showDataLabels: _showDataLabels,
    showLegend: _showLegend,
    boldLabels: _boldLabels,
    boldLegends: _boldLegends,
    showTooltipValue: _showTooltipValue,
    minimumLabelValue: _minimumLabelValue,
    isBoxVisible: _isBoxVisible,
    chartBackground: _chartBackground,
    valueFormatter: _valueFormatter,
    valueSuffix: _valueSuffix,
    height: _height,
    plugins: _plugins,
    layout: _layout,
    animation: _animation,
    onClick: _onClick,
    ...remainingOptions
  } = options ?? {};

  return {
    ...remainingOptions,

    height: options?.height ?? `var(--treemap-chart-height, ${TREEMAP_CHART_CONFIG.defaultHeight})`,

    ...(options?.chartBackground !== undefined
      ? {
          chartBackground: resolveColor(styles, options.chartBackground),
        }
      : {}),

    responsive: true,
    maintainAspectRatio: false,

    layout: {
      padding: 0,
      ...layoutConfig,
    },

    plugins: {
      ...pluginOptions,

      legend:
        pluginOptions['legend'] === false
          ? false
          : {
              ...legendConfig,

              display:
                options?.showLegend ??
                (typeof legendConfig['display'] === 'boolean' ? legendConfig['display'] : false),

              labels: {
                color: colors.axisText,
                ...legendLabelsConfig,

                font: {
                  ...legendFontConfig,

                  weight:
                    options?.boldLegends === undefined
                      ? (legendFontConfig['weight'] ?? 'normal')
                      : options.boldLegends
                        ? 'bold'
                        : 'normal',
                },
              },
            },

      tooltip:
        pluginOptions['tooltip'] === false
          ? false
          : {
              enabled: true,
              backgroundColor: colors.tooltipBackground,
              titleColor: colors.tooltipText,
              bodyColor: colors.tooltipText,
              borderColor: colors.tooltipBorder,
              borderWidth: TREEMAP_CHART_CONFIG.tooltipBorderWidth,
              displayColors: true,

              ...tooltipConfig,

              ...Object.fromEntries(
                [
                  'backgroundColor',
                  'titleColor',
                  'bodyColor',
                  'footerColor',
                  'borderColor',
                ].flatMap((key) => {
                  const color = tooltipConfig[key];

                  return typeof color === 'string' ? [[key, resolveColor(styles, color)]] : [];
                }),
              ),

              callbacks: {
                title: (items: TooltipItem<'treemap'>[]): string => {
                  const firstItem = items[0];

                  return firstItem
                    ? (getTreemapLabel(resolveNode(firstItem.raw)) ?? 'Treemap item')
                    : '';
                },

                label: (item: TooltipItem<'treemap'>): string => {
                  if (options?.showTooltipValue === false) {
                    return '';
                  }

                  const value = getTreemapValue(item.raw, resolveNode(item.raw));

                  if (value === undefined) return '';

                  return `Value: ${formatValue(value, options)}`;
                },

                afterLabel: (item: TooltipItem<'treemap'>): string => {
                  const node = resolveNode(item.raw);
                  const group = node.source?.groupName;

                  return group && !node.isGroup ? `Group: ${group}` : '';
                },

                ...tooltipCallbacksConfig,
              },
            },

      datalabels:
        pluginOptions['datalabels'] === false
          ? false
          : {
              display: false,
              ...datalabelsConfig,
            },
    },

    animation:
      optionRecord?.['animation'] === false
        ? false
        : {
            duration: TREEMAP_CHART_CONFIG.animationDuration,
            easing: TREEMAP_CHART_CONFIG.animationEasing,
            ...animationConfig,
          },

    ...(options?.onClick !== undefined ? { onClick: options.onClick } : {}),
  } as unknown as ChartJSOptions;
};
