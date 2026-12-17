export interface ScatterChartTransformerConfig {
  readonly xKey?: string;
  readonly yKey?: string;
  readonly defaultValue?: number;
}

export interface BubbleChartTransformerConfig extends ScatterChartTransformerConfig {
  readonly valueKey?: string;
}

export type ScatterLineChartTransformerConfig = ScatterChartTransformerConfig;
