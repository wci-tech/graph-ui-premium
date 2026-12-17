import type { ChartData } from '@/engines/engine.types';
import { type DataTransformer, transformCategoricalChartData } from '@/engines/transformers/shared';

import type { CircularChartTransformerConfig } from './CircularChart.types';

export const transformCircularChartData: DataTransformer<
  CircularChartTransformerConfig,
  ChartData
> = transformCategoricalChartData;
