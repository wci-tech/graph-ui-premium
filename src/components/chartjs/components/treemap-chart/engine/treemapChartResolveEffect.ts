import type { ChartJSEffectStyleModule } from '@/components/chartjs/common-effects';

import type { TreemapChartEffect } from '../TreemapChart.types';

import { getComponent } from './__registry__';
import type { TreemapChartResolvedConfig } from './TreemapChartEngine.types';

/**
 * Resolves a registered animation effect. Missing or unloaded effects use the
 * native chart defaults until their effect configuration is available.
 *
 * @param effect - Selected chart animation effect.
 * @returns Resolved effect configuration or undefined.
 */
export const resolveTreemapChartEffect = (
  effect: TreemapChartEffect | undefined,
): TreemapChartResolvedConfig | undefined => {
  if (!effect || effect === 'none') return undefined;

  const module = getComponent(effect) as ChartJSEffectStyleModule | undefined;

  return module?.resolve() as TreemapChartResolvedConfig | undefined;
};
