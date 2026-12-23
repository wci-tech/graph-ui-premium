import type { ChartSeriesItem } from '@/engines/engine.types';

export type RadialChartSeriesConfig = Pick<
  ChartSeriesItem,
  'label' | 'color' | 'pointColor' | 'pointRadius' | 'borderWidth'
> & {
  readonly key: string;
};

export interface RadialChartTransformerConfig {
  readonly labelKey: string;
  readonly series: readonly RadialChartSeriesConfig[];
  readonly defaultValue?: number;
}
