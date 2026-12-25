import type { ChartJSEffectStyleModule } from '@/components/chartjs/common-effects';

import type { StackedBarChartEffect } from '../StackedBarChart.types';

import { getComponent } from './__registry__';
import type { StackedBarChartResolvedConfig } from './StackedBarChartEngine.types';

/**
 * Resolves a registered animation effect. Missing or unloaded effects use the
 * native chart defaults until their effect configuration is available.
 *
 * @param effect - Selected chart animation effect.
 * @returns Resolved effect configuration or undefined.
 */
export const resolveStackedBarChartEffect = (
  effect: StackedBarChartEffect | undefined,
): StackedBarChartResolvedConfig | undefined => {
  if (!effect || effect === 'none') return undefined;

  const module = getComponent(effect) as ChartJSEffectStyleModule | undefined;

  return module?.resolve() as StackedBarChartResolvedConfig | undefined;
};
