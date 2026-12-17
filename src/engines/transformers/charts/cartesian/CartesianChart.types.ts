import type { ChartSeriesItem } from '@/engines/engine.types';

export type CartesianChartSeriesConfig = Pick<
  ChartSeriesItem,
  'label' | 'color' | 'pointColor' | 'pointRadius' | 'borderWidth' | 'borderRadius'
> & {
  readonly key: string;
};

export interface CartesianChartTransformerConfig {
  readonly labelKey: string;
  readonly series: readonly CartesianChartSeriesConfig[];
  readonly defaultValue?: number;
}
