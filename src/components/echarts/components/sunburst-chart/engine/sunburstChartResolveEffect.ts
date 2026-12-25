import type { EChartsEffectStyleModule } from '../../../common-effects/EChartsEffect.types';
import type { SunburstChartEffect } from '../SunburstChart.types';

import { getComponent } from './__registry__';
import type { SunburstChartResolvedConfig } from './SunburstChartEngine.types';

export const resolveSunburstChartEffect = (
  effect: SunburstChartEffect | undefined,
): SunburstChartResolvedConfig | undefined => {
  if (!effect || effect === 'none') {
    return undefined;
  }

  const module = getComponent(effect) as EChartsEffectStyleModule | undefined;

  return module?.resolve();
};
