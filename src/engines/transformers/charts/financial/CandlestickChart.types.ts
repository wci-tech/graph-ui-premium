/**
 * Configuration for transforming raw financial data into candlestick chart data.
 *
 * Supports custom property mappings for date, OHLC values, and trading volume.
 */
export interface CandlestickChartTransformerConfig {
  readonly label: string;
  readonly dateKey?: string;
  readonly openKey?: string;
  readonly highKey?: string;
  readonly lowKey?: string;
  readonly closeKey?: string;
  readonly volumeKey?: string;
}
