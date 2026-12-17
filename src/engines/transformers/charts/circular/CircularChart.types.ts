import type { ChartSeriesItem } from '@/engines/engine.types';

export type CircularChartSeriesConfig = Pick<ChartSeriesItem, 'label' | 'color'> & {
  readonly key: string;
};

export interface CircularChartTransformerConfig {
  readonly labelKey: string;
  readonly series: readonly CircularChartSeriesConfig[];
  readonly defaultValue?: number;
}
