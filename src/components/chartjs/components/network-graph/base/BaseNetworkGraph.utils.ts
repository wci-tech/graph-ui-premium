import { isObject, isString, safeTrim } from '@wci-tech/core-ui-premium';
import type { Plugin } from 'chart.js';

import { CHART_COLOR_VARIABLES, CHART_TOKEN_VARIABLES } from '@/common/constants/Chart.colors';
import type {
  ChartJSData,
  ChartJSDataset,
  ChartJSOptions,
} from '@/components/chartjs/ChartJS.types';

import type {
  NetworkGraphColors,
  NetworkGraphData,
  NetworkGraphOptions,
  NetworkGraphResolvedColors,
} from '../NetworkGraph.types';

import { NETWORK_GRAPH_CONFIG } from './BaseNetworkGraph.constants';

interface ChartJSGraphNode extends Record<string, unknown> {
  readonly id: string;
  readonly label: string;
  readonly value: number;
}

interface ChartJSGraphEdge {
  readonly source: number;
  readonly target: number;
}

interface TooltipContext {
  readonly raw?: unknown;
}

interface NetworkCrosshairOptions {
  readonly enabled?: boolean;
  readonly color?: string;
  readonly width?: number;
  readonly dash?: number[];
  readonly showHorizontal?: boolean;
  readonly showVertical?: boolean;
}

interface NetworkGraphDataParams {
  readonly element: HTMLElement;
  readonly data: NetworkGraphData;
  readonly colors: NetworkGraphResolvedColors;
  readonly options?: NetworkGraphOptions;
}

interface NetworkGraphOptionsParams {
  readonly element: HTMLElement;
  readonly options?: NetworkGraphOptions;
  readonly colors: NetworkGraphResolvedColors;
}

const getRecordConfig = (
  source: Record<string, unknown> | undefined,
  key: string,
): Record<string, unknown> => {
  const value = source?.[key];
  return isObject(value) ? value : {};
};

const CSS_VARIABLE_PATTERN = /^var\(\s*(--[^,\s)]+)\s*(?:,\s*(.+))?\)$/;

const resolveCssVariable = (styles: CSSStyleDeclaration, variableName: string): string => {
  const value = safeTrim(styles.getPropertyValue(variableName));
  if (!value) throw new Error(`[NetworkGraph] Missing required CSS variable "${variableName}".`);
  return value;
};

const resolveColor = (styles: CSSStyleDeclaration, color: string): string => {
  const normalizedColor = safeTrim(color);
  const match = normalizedColor.match(CSS_VARIABLE_PATTERN);
  if (!match) return normalizedColor;
  const variableName = match[1];
  if (!variableName) return normalizedColor;
  const resolvedColor = safeTrim(styles.getPropertyValue(variableName));
  if (resolvedColor) return resolveColor(styles, resolvedColor);
  const fallback = safeTrim(match[2]);
  if (fallback) return resolveColor(styles, fallback);
  throw new Error(`[NetworkGraph] Unable to resolve CSS color variable "${variableName}".`);
};

const resolveDefaultSeriesColors = (styles: CSSStyleDeclaration): string[] =>
  CHART_COLOR_VARIABLES.map((variableName) =>
    resolveColor(styles, resolveCssVariable(styles, variableName)),
  );

export const resolveNetworkGraphColors = (
  element: HTMLElement,
  colors?: NetworkGraphColors,
): NetworkGraphResolvedColors => {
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

export const createNetworkGraphCrosshairPlugin = (): Plugin<'forceDirectedGraph'> => {
  let pointer: { x: number; y: number } | undefined;

  return {
    id: 'networkCrosshair',
    afterEvent: (_chart, args, options) => {
      const { x, y, type } = args.event;
      const config = options as NetworkCrosshairOptions;
      const next =
        config.enabled === true &&
        args.inChartArea &&
        type !== 'mouseout' &&
        typeof x === 'number' &&
        typeof y === 'number'
          ? { x, y }
          : undefined;

      if (pointer?.x !== next?.x || pointer?.y !== next?.y) {
        pointer = next;
        args.changed = true;
      }
    },
    afterDatasetsDraw: (chart, _args, options) => {
      const config = options as NetworkCrosshairOptions;

      if (config.enabled !== true || !pointer) return;

      const { ctx, chartArea } = chart;
      const { x, y } = pointer;

      if (x < chartArea.left || x > chartArea.right || y < chartArea.top || y > chartArea.bottom) {
        return;
      }

      ctx.save();
      ctx.strokeStyle = config.color ?? '';
      ctx.lineWidth = config.width ?? NETWORK_GRAPH_CONFIG.crosshairWidth;
      ctx.setLineDash(config.dash ?? [...NETWORK_GRAPH_CONFIG.crosshairDash]);

      if (config.showHorizontal !== false) {
        ctx.beginPath();
        ctx.moveTo(chartArea.left, y);
        ctx.lineTo(chartArea.right, y);
        ctx.stroke();
      }

      if (config.showVertical !== false) {
        ctx.beginPath();
        ctx.moveTo(x, chartArea.top);
        ctx.lineTo(x, chartArea.bottom);
        ctx.stroke();
      }

      ctx.restore();
    },
    afterDestroy: () => {
      pointer = undefined;
    },
  };
};

export const createNetworkGraphData = ({
  element,
  data,
  colors,
  options,
}: NetworkGraphDataParams): ChartJSData => {
  const styles = getComputedStyle(element);
  const nodeIndexes = new Map(data.nodes.map((node, index) => [String(node.id), index]));
  const nodeColors = data.nodes.map((node, index) =>
    node.color !== undefined
      ? resolveColor(styles, node.color)
      : (colors.series[index % colors.series.length] ?? colors.axisLine),
  );
  const radii = data.nodes.map(
    (node) =>
      options?.nodeRadius ??
      (node.size !== undefined ? node.size / 2 : NETWORK_GRAPH_CONFIG.nodeRadius),
  );
  const graphNodes: ChartJSGraphNode[] = data.nodes.map((node, index) => ({
    id: String(node.id),
    label: node.label,
    value: node.size ?? (radii[index] ?? NETWORK_GRAPH_CONFIG.nodeRadius) * 2,
  }));
  const graphEdges: ChartJSGraphEdge[] = [];
  const edgeColors: string[] = [];
  let hasEdgeColor = false;
  const nativeElements = getRecordConfig(isObject(options) ? options : undefined, 'elements');
  const nativeEdge = getRecordConfig(nativeElements, 'edgeLine');
  const nativePoint = getRecordConfig(nativeElements, 'point');
  const defaultEdgeColor = isString(nativeEdge['borderColor'])
    ? resolveColor(styles, nativeEdge['borderColor'])
    : (colors.series[1 % colors.series.length] ?? colors.axisLine);

  for (const edge of data.edges) {
    const source = nodeIndexes.get(String(edge.from));
    const target = nodeIndexes.get(String(edge.to));

    if (source === undefined || target === undefined) continue;

    graphEdges.push({ source, target });
    hasEdgeColor ||= edge.color !== undefined;
    edgeColors.push(edge.color !== undefined ? resolveColor(styles, edge.color) : defaultEdgeColor);
  }

  const dataset = {
    label: data.label ?? 'Network',
    data: graphNodes,
    edges: graphEdges,
    ...(nativePoint['backgroundColor'] === undefined ? { pointBackgroundColor: nodeColors } : {}),
    ...(nativePoint['borderColor'] === undefined ? { pointBorderColor: nodeColors } : {}),
    ...(nativePoint['radius'] === undefined ? { pointRadius: radii } : {}),
    ...(nativePoint['hoverRadius'] === undefined
      ? {
          pointHoverRadius: radii.map(
            (radius) => options?.nodeHoverRadius ?? radius * NETWORK_GRAPH_CONFIG.nodeHoverScale,
          ),
        }
      : {}),
    ...(edgeColors.length > 0 && (nativeEdge['borderColor'] === undefined || hasEdgeColor)
      ? { lineBorderColor: edgeColors }
      : {}),
  };

  return {
    labels: data.nodes.map((node) => node.label),
    // Graph controller supports indexable point and line options in addition to the standard dataset.
    datasets: [dataset as unknown as ChartJSDataset],
  };
};

export const createNetworkGraphOptions = ({
  element,
  options,
  colors,
}: NetworkGraphOptionsParams): ChartJSOptions => {
  const optionRecord = isObject(options) ? options : undefined;
  const pluginOptions = getRecordConfig(optionRecord, 'plugins');
  const legendConfig = getRecordConfig(pluginOptions, 'legend');
  const legendLabelsConfig = getRecordConfig(legendConfig, 'labels');
  const legendFontConfig = getRecordConfig(legendLabelsConfig, 'font');
  const tooltipConfig = getRecordConfig(pluginOptions, 'tooltip');
  const datalabelsConfig = getRecordConfig(pluginOptions, 'datalabels');
  const datalabelFontConfig = getRecordConfig(datalabelsConfig, 'font');
  const networkCrosshairConfig = getRecordConfig(pluginOptions, 'networkCrosshair');
  const interactionConfig = getRecordConfig(optionRecord, 'interaction');
  const layoutConfig = getRecordConfig(optionRecord, 'layout');
  const layoutPadding = layoutConfig['padding'];
  const scales = getRecordConfig(optionRecord, 'scales');
  const elements = getRecordConfig(optionRecord, 'elements');
  const simulation = getRecordConfig(optionRecord, 'simulation');
  const forces = getRecordConfig(simulation, 'forces');
  const events = optionRecord?.['events'];
  const crosshairEnabled =
    options?.crosshair === true && !(Array.isArray(events) && events.length === 0);

  const {
    crosshair: _crosshair,
    scales: _scales,
    elements: _elements,
    plugins: _plugins,
    layout: _layout,
    simulationIterations: _simulationIterations,
    manyBodyStrength: _manyBodyStrength,
    linkDistance: _linkDistance,
    edgeWidth: _edgeWidth,
    nodeRadius: _nodeRadius,
    nodeHoverRadius: _nodeHoverRadius,
    height: _height,
    isBoxVisible: _isBoxVisible,
    chartBackground: _chartBackground,
    showLegend: _showLegend,
    boldLabels: _boldLabels,
    ...remainingOptions
  } = options ?? {};

  return {
    ...remainingOptions,
    height: options?.height ?? `var(--network-graph-height, ${NETWORK_GRAPH_CONFIG.defaultHeight})`,
    ...(options?.chartBackground !== undefined
      ? { chartBackground: resolveColor(getComputedStyle(element), options.chartBackground) }
      : {}),
    animation: {
      duration: NETWORK_GRAPH_CONFIG.animationDuration,
      easing: 'easeOutCubic',
      ...options?.animation,
    },
    responsive: true,
    maintainAspectRatio: false,
    clip: false,
    interaction: {
      mode: 'nearest',
      intersect: true,
      ...interactionConfig,
    },
    layout: {
      ...layoutConfig,
      padding:
        typeof layoutPadding === 'number'
          ? layoutPadding
          : {
              ...NETWORK_GRAPH_CONFIG.layoutPadding,
              ...(isObject(layoutPadding) ? layoutPadding : {}),
            },
    },
    simulation: {
      autoRestart: true,
      initialIterations: options?.simulationIterations ?? NETWORK_GRAPH_CONFIG.simulationIterations,
      ...simulation,
      forces: {
        center: true,
        manyBody: {
          strength: options?.manyBodyStrength ?? NETWORK_GRAPH_CONFIG.manyBodyStrength,
        },
        link: {
          distance: options?.linkDistance ?? NETWORK_GRAPH_CONFIG.linkDistance,
        },
        ...forces,
      },
    },
    scales: {
      ...scales,
      x: {
        display: false,
        grace: '10%',
        ...getRecordConfig(scales, 'x'),
      },
      y: {
        display: false,
        grace: '10%',
        ...getRecordConfig(scales, 'y'),
      },
    },
    elements: {
      ...elements,
      edgeLine: {
        borderColor: colors.series[1 % colors.series.length] ?? colors.axisLine,
        borderWidth: options?.edgeWidth ?? NETWORK_GRAPH_CONFIG.edgeWidth,
        tension: NETWORK_GRAPH_CONFIG.edgeTension,
        ...getRecordConfig(elements, 'edgeLine'),
      },
      point: {
        backgroundColor: colors.series[0],
        borderColor: colors.series[0],
        radius: options?.nodeRadius ?? NETWORK_GRAPH_CONFIG.nodeRadius,
        hoverRadius: options?.nodeHoverRadius ?? NETWORK_GRAPH_CONFIG.nodeHoverRadius,
        ...getRecordConfig(elements, 'point'),
      },
    },
    plugins: {
      ...pluginOptions,
      crosshair: {
        ...getRecordConfig(pluginOptions, 'crosshair'),
        enabled: false,
      },
      candlestickCrosshair: {
        ...getRecordConfig(pluginOptions, 'candlestickCrosshair'),
        enabled: false,
      },
      networkCrosshair: {
        color: colors.axisLine,
        width: NETWORK_GRAPH_CONFIG.crosshairWidth,
        dash: Array.from(NETWORK_GRAPH_CONFIG.crosshairDash),
        showHorizontal: true,
        showVertical: true,
        ...networkCrosshairConfig,
        enabled: crosshairEnabled,
      },
      legend:
        pluginOptions['legend'] === false
          ? false
          : {
              display: options?.showLegend ?? false,
              position: 'bottom',
              ...legendConfig,
              labels: {
                color: colors.axisText,
                ...legendLabelsConfig,
                font: {
                  size: NETWORK_GRAPH_CONFIG.labelFontSize,
                  weight: options?.boldLabels ? 'bold' : 'normal',
                  ...legendFontConfig,
                },
              },
            },
      tooltip:
        pluginOptions['tooltip'] === false
          ? false
          : {
              enabled: true,
              displayColors: false,
              backgroundColor: colors.tooltipBackground,
              titleColor: colors.tooltipText,
              bodyColor: colors.tooltipText,
              borderColor: colors.tooltipBorder,
              borderWidth: NETWORK_GRAPH_CONFIG.tooltipBorderWidth,
              ...tooltipConfig,
              callbacks: {
                title: () => '',
                label: (context: TooltipContext): string => {
                  const raw = context.raw;

                  if (isObject(raw) && isString(raw['label'])) {
                    return raw['label'];
                  }

                  return '';
                },
                ...getRecordConfig(tooltipConfig, 'callbacks'),
              },
            },
      datalabels:
        pluginOptions['datalabels'] === false
          ? false
          : {
              display: true,
              color: colors.axisText,
              anchor: 'center',
              align: 'right',
              offset: NETWORK_GRAPH_CONFIG.labelOffset,
              clamp: true,
              clip: false,
              formatter: (value: unknown): string =>
                isObject(value) && isString(value['label']) ? value['label'] : '',
              ...datalabelsConfig,
              font: {
                size: NETWORK_GRAPH_CONFIG.labelFontSize,
                weight: options?.boldLabels ? 'bold' : 'normal',
                ...datalabelFontConfig,
              },
            },
    },
  } as unknown as ChartJSOptions;
};
