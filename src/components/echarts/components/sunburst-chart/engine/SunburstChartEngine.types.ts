import type { ComponentType } from 'react';

import type { EChartsOption } from 'echarts';

import type { EChartsEffectStyleModule } from '../../../common-effects';
import type {
  SunburstChartCustomStyles,
  SunburstChartEffect,
  SunburstChartProps,
} from '../SunburstChart.types';

export type SunburstChartRegistryKey = Exclude<SunburstChartEffect, 'none'>;

export type SunburstChartResolvedConfig = {
  readonly customStyles?: SunburstChartCustomStyles;

  readonly options?: EChartsOption;
};

export type SunburstChartRegistryEntry =
  | EChartsEffectStyleModule
  | ComponentType<SunburstChartProps>;
