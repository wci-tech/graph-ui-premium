import type { ChartJSEffectStyleModule } from '@/components/chartjs/common-effects';

import type { FunnelChartEffect } from '../FunnelChart.types';

import { getComponent } from './__registry__';
import type { FunnelChartResolvedConfig } from './FunnelChartEngine.types';

/**
 * Resolves a registered animation effect. Missing or unloaded effects use the
 * native chart defaults until their effect configuration is available.
 *
 * @param effect - Selected chart animation effect.
 * @returns Resolved effect configuration or undefined.
 */
export const resolveFunnelChartEffect = (
  effect: FunnelChartEffect | undefined,
): FunnelChartResolvedConfig | undefined => {
  if (!effect || effect === 'none') return undefined;

  const module = getComponent(effect) as ChartJSEffectStyleModule | undefined;

  return module?.resolve() as FunnelChartResolvedConfig | undefined;
};
