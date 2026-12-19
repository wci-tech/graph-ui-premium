export interface HeatmapChartTransformerConfig {
  readonly label: string;
  readonly xKey?: string;
  readonly yKey?: string;
  readonly valueKey?: string;
  readonly colorKey?: string;
  readonly defaultValue?: number;
}
