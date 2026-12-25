import type {
  ChartAppearance,
  ChartColors,
  ChartCustomStyles,
  ChartEffect,
  ChartEngine,
  ChartOptions,
  ChartProps as EngineChartProps,
  DownloadPlacement,
} from '@/engines/engine.types';

/* -------------------------------------------------------------------------- */
/* Shared specialized chart props                                              */
/* -------------------------------------------------------------------------- */

type SharedSpecialChartProps = {
  readonly engine?: ChartEngine;

  readonly chartId?: string;

  readonly appearance?: ChartAppearance;

  readonly effect?: ChartEffect;

  readonly colors?: ChartColors;

  readonly lazyLoadOnVisible?: boolean;

  readonly showDownload?: boolean;

  readonly downloadPlacement?: DownloadPlacement;

  readonly customStyles?: ChartCustomStyles;

  readonly className?: string;

  readonly testId?: string;
};

/* -------------------------------------------------------------------------- */
/* Heatmap                                                                     */
/* -------------------------------------------------------------------------- */

export type SharedHeatmapPoint = {
  readonly x: string;

  readonly y: string;

  readonly v: number;

  readonly color?: string;
};

type SharedHeatmapSeries = {
  readonly label: string;

  readonly data: readonly SharedHeatmapPoint[];

  readonly color?: string;
};

type SharedHeatmapData = {
  readonly labels: readonly string[];

  readonly series: readonly SharedHeatmapSeries[];

  readonly type?: string;
};

export type SharedHeatmapChartProps = SharedSpecialChartProps & {
  readonly type: 'heatmap';

  readonly data: SharedHeatmapData;

  readonly options?: ChartOptions;
};

/* -------------------------------------------------------------------------- */
/* Network                                                                     */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* Chart 1 Network                                                             */
/* -------------------------------------------------------------------------- */

type SharedChart1NetworkNode = {
  readonly id: string;

  readonly label: string;

  readonly size?: number;
};

type SharedChart1NetworkEdge = {
  readonly from: string;

  readonly to: string;
};

type SharedChart1NetworkData = {
  readonly labels?: readonly string[];

  readonly series?: readonly never[];

  readonly nodes: readonly SharedChart1NetworkNode[];

  readonly edges: readonly SharedChart1NetworkEdge[];

  readonly type?: string;
};

/* -------------------------------------------------------------------------- */
/* Chart 2 Network                                                             */
/* -------------------------------------------------------------------------- */

type SharedChart2NetworkNode = {
  readonly id: string;

  readonly name: string;

  readonly value?: number;

  readonly symbolSize?: number;

  readonly itemStyle?: {
    readonly color?: string;
  };
};

type SharedChart2NetworkLink = {
  readonly source: string;

  readonly target: string;

  readonly value?: number;
};

type SharedChart2NetworkSeries = {
  readonly label?: string;

  readonly data?: readonly number[];

  readonly nodes: readonly SharedChart2NetworkNode[];

  readonly links: readonly SharedChart2NetworkLink[];
};

type SharedChart2NetworkData = {
  readonly labels?: readonly string[];

  readonly series: readonly SharedChart2NetworkSeries[];

  readonly type?: string;
};

type SharedNetworkData = SharedChart1NetworkData | SharedChart2NetworkData;

export type SharedNetworkChartProps = SharedSpecialChartProps & {
  readonly type: 'network';

  readonly data: SharedNetworkData;

  readonly options?: ChartOptions;
};

/* -------------------------------------------------------------------------- */
/* Scatter                                                                     */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/* Chart 1 Scatter                                                             */
/* -------------------------------------------------------------------------- */

export type Chart1ScatterPoint = {
  readonly x: number;

  readonly y: number;
};

export type Chart1ScatterDataset = {
  readonly label: string;

  readonly data: readonly Chart1ScatterPoint[];

  readonly color?: string;

  readonly pointRadius?: number;

  readonly pointHoverRadius?: number;
};

export type Chart1ScatterData = {
  readonly data: readonly Chart1ScatterDataset[];
};

/* -------------------------------------------------------------------------- */
/* Chart 2 Scatter                                                             */
/* -------------------------------------------------------------------------- */

export type Chart2ScatterPoint = readonly [number, number];

export type Chart2ScatterSeries = {
  readonly label: string;

  readonly data: readonly Chart2ScatterPoint[];

  readonly color?: string;

  readonly symbolSize?: number;
};

export type Chart2ScatterData = {
  readonly data: {
    readonly series: readonly Chart2ScatterSeries[];
  };
};

/* -------------------------------------------------------------------------- */
/* Shared Scatter                                                              */
/* -------------------------------------------------------------------------- */

export type SharedScatterData = Chart1ScatterData | Chart2ScatterData;

export type SharedScatterChartProps = SharedSpecialChartProps & {
  readonly type: 'scatter';

  readonly data: SharedScatterData;

  readonly options?: ChartOptions;
};

/* -------------------------------------------------------------------------- */
/* Sunburst                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Defines the visual styling overrides supported by an individual
 * Sunburst node.
 */
export type SharedSunburstItemStyle = {
  readonly color?: string;

  readonly borderColor?: string;

  readonly borderWidth?: number;

  readonly borderRadius?: number;

  readonly opacity?: number;
};

/**
 * Defines an individual hierarchical Sunburst node.
 *
 * Leaf nodes can provide a numeric value, while parent nodes can
 * contain nested children without requiring an explicit value.
 *
 * Supports individual node colors, styling and link configuration.
 */
export type SharedSunburstDataItem = {
  readonly name: string;

  readonly value?: number;

  readonly children?: SharedSunburstDataItem[];

  readonly link?: string;

  readonly target?: string;

  readonly color?: string;

  readonly itemStyle?: SharedSunburstItemStyle;
};

/**
 * Defines a Sunburst series containing flat or hierarchical nodes.
 */
export type SharedSunburstSeries = {
  readonly label: string;

  readonly data: SharedSunburstDataItem[];

  readonly color?: string;
};

/**
 * Defines the shared Sunburst Chart data contract.
 *
 * Sunburst does not require categorical labels. An empty labels array
 * maintains compatibility with the shared chart data structure.
 */
export type SharedSunburstData = {
  readonly labels: string[];

  readonly series: SharedSunburstSeries[];
};

/**
 * Defines the public Sunburst Chart props.
 *
 * Sunburst is supported exclusively by Chart 2 (ECharts).
 * Automatic engine selection is also supported.
 */
export type SharedSunburstChartProps = SharedSpecialChartProps & {
  readonly type: 'sunburst';

  readonly engine?: 'auto' | 'chart-2';

  readonly data: SharedSunburstData;

  readonly options?: ChartOptions;
};

/* -------------------------------------------------------------------------- */
/* Engine-managed charts                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Charts that already use the normalized engine data contract.
 *
 * Their data, colors, options, appearance, effects, and common props
 * are defined by the engine layer and should not be duplicated here.
 *
 * Sunburst is explicitly removed from the generic chart type
 * discriminator because it uses a specialized hierarchical data contract.
 */
export type SharedEngineChartProps = Exclude<
  EngineChartProps,
  {
    readonly type: 'heatmap' | 'network' | 'scatter' | 'sunburst';
  }
> & {
  readonly type: Exclude<EngineChartProps['type'], 'sunburst'>;
};

/* -------------------------------------------------------------------------- */
/* Public Chart props                                                          */
/* -------------------------------------------------------------------------- */

export type ChartProps =
  | SharedEngineChartProps
  | SharedHeatmapChartProps
  | SharedNetworkChartProps
  | SharedScatterChartProps
  | SharedSunburstChartProps;

/* -------------------------------------------------------------------------- */
/* Re-exports                                                                  */
/* -------------------------------------------------------------------------- */

export type {
  ChartAppearance,
  ChartCandlestickColors,
  ChartColors,
  ChartCustomStyles,
  ChartData,
  ChartEffect,
  ChartEngine,
  ChartOptions,
  ChartSeriesItem,
  ChartType,
  DownloadPlacement,
  EngineModule,
  EngineRendererProps,
  ResolvedChartEngine,
} from '@/engines/engine.types';
