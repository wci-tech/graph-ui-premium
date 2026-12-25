/**
 * Configuration for transforming raw hierarchical data into Sunburst chart data.
 *
 * Supports custom property mappings for node names, values, children,
 * and optional node colors.
 */
export interface SunburstChartTransformerConfig {
  readonly label: string;
  readonly nameKey?: string;
  readonly valueKey?: string;
  readonly childrenKey?: string;
  readonly colorKey?: string;
  readonly defaultValue?: number;
}
