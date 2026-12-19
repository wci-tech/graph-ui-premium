import type { EChartsOption, GraphSeriesOption } from 'echarts';

import type { EChartsDefinition } from '@/components/echarts/ECharts.types';

import { NETWORK_GRAPH_CONFIG } from './base/BaseNetworkGraph.constants';
import type { NetworkGraphDefinition } from './base/BaseNetworkGraph.utils';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (character) => HTML_ENTITIES[character] ?? character);

const getDefinition = (definition: EChartsDefinition): NetworkGraphDefinition =>
  definition as unknown as NetworkGraphDefinition;

export const getNetworkConfig = (definition: EChartsDefinition): EChartsOption => {
  const networkDefinition = getDefinition(definition);
  const colors = networkDefinition.networkGraphColors;
  const options = networkDefinition.options;
  const series: GraphSeriesOption[] = networkDefinition.series.map((item, seriesIndex) => {
    const edgeColor = colors.series[(seriesIndex + 1) % colors.series.length] ?? colors.axisLine;
    return {
      id: `network-series-${seriesIndex}`,
      name: item.label ?? `Network ${seriesIndex + 1}`,
      type: 'graph',
      layout: 'force',
      ...NETWORK_GRAPH_CONFIG.layoutPadding,
      roam: options?.roam ?? true,
      draggable: options?.draggable ?? true,
      data: item.nodes.map((node) => ({
        ...(node.id !== undefined ? { id: node.id } : {}),
        name: node.name,
        ...(node.value !== undefined ? { value: node.value } : {}),
        symbolSize: node.symbolSize,
        itemStyle: {
          color: node.color,
        },
      })),
      links: item.links.map((link) => ({
        source: String(link.source),
        target: String(link.target),
        ...(link.value !== undefined ? { value: link.value } : {}),
        ...(link.color !== undefined ? { lineStyle: { color: link.color } } : {}),
      })),
      label: {
        show: true,
        distance: NETWORK_GRAPH_CONFIG.labelOffset,
        fontWeight: options?.boldLabels ? 'bold' : 'normal',
        position: 'right',
        formatter: '{b}',
        fontSize: NETWORK_GRAPH_CONFIG.labelFontSize,
        color: colors.axisText,
      },
      force: {
        repulsion:
          options?.repulsion ??
          (item.nodes.length > NETWORK_GRAPH_CONFIG.largeNetworkThreshold
            ? NETWORK_GRAPH_CONFIG.largeNetworkRepulsion
            : NETWORK_GRAPH_CONFIG.repulsion),
        gravity: options?.gravity ?? NETWORK_GRAPH_CONFIG.gravity,
        edgeLength: options?.edgeLength ?? [...NETWORK_GRAPH_CONFIG.edgeLength],
        friction: options?.friction ?? NETWORK_GRAPH_CONFIG.friction,
        layoutAnimation: options?.animation !== false,
      },
      lineStyle: {
        color: edgeColor,
        width: NETWORK_GRAPH_CONFIG.lineWidth,
        opacity: NETWORK_GRAPH_CONFIG.lineOpacity,
        curveness: NETWORK_GRAPH_CONFIG.lineCurveness,
      },
      emphasis: {
        focus: 'adjacency',
        scale: NETWORK_GRAPH_CONFIG.nodeHoverScale,
        lineStyle: {
          width: NETWORK_GRAPH_CONFIG.emphasisLineWidth,
          opacity: NETWORK_GRAPH_CONFIG.emphasisLineOpacity,
        },
      },
    };
  });
  return {
    animation: true,
    animationDuration: NETWORK_GRAPH_CONFIG.animationDuration,
    animationDurationUpdate: NETWORK_GRAPH_CONFIG.animationDuration,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicOut',
    ...(networkDefinition.chartBackground !== undefined ? { backgroundColor: networkDefinition.chartBackground } : {}),
    tooltip: {
      trigger: 'item',
      confine: true,
      borderWidth: NETWORK_GRAPH_CONFIG.tooltipBorderWidth,
      backgroundColor: colors.tooltipBackground,
      borderColor: colors.tooltipBorder,
      textStyle: {
        color: colors.tooltipText,
      },
      formatter: (params: unknown): string => {
        if (!isRecord(params)) return '';
        const dataType = params['dataType'];
        const name = params['name'];
        const data = params['data'];
        if (dataType === 'node') return escapeHtml(String(name ?? ''));
        if (!isRecord(data)) return '';
        return `<b>Connection:</b> ${escapeHtml(String(data['source'] ?? ''))} &gt; ${escapeHtml(String(data['target'] ?? ''))}`;
      },
    },
    legend: {
      show: options?.showLegend ?? false,
      bottom: NETWORK_GRAPH_CONFIG.legendBottom,
      textStyle: {
        color: colors.axisText,
        fontSize: NETWORK_GRAPH_CONFIG.labelFontSize,
        fontWeight: options?.boldLabels ? 'bold' : 'normal',
      },
    },
    series,
  };
};
