import type { ChartData } from '@/engines/engine.types';
import { type DataTransformer, transformCategoricalChartData } from '@/engines/transformers/shared';

import type { CartesianChartTransformerConfig } from './CartesianChart.types';


export const transformCartesianChartData: DataTransformer<
  CartesianChartTransformerConfig,
  ChartData
> = transformCategoricalChartData;
