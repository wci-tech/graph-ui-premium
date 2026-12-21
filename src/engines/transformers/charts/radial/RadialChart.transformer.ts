import type { ChartData } from '@/engines/engine.types';
import { type DataTransformer, transformCategoricalChartData } from '@/engines/transformers/shared';

import type { RadialChartTransformerConfig } from './RadialChart.types';

export const transformRadialChartData: DataTransformer<RadialChartTransformerConfig, ChartData> =
  transformCategoricalChartData;
