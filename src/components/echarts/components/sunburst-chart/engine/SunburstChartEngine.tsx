/** @jsxImportSource @emotion/react */
import { useMemo } from 'react';

import { css } from '@emotion/react';

import BaseSunburstChart from '../base/BaseSunburstChart';
import { SUNBURST_CHART_CONFIG } from '../base/BaseSunburstChart.constants';
import type {
  SunburstChartCustomStyles,
  SunburstChartOptions,
  SunburstChartProps,
} from '../SunburstChart.types';

import { resolveSunburstChartEffect } from './sunburstChartResolveEffect';

/**
 * Resolves shared entrance effects while preserving caller options and styles.
 */
export const SunburstChartEngine = (props: SunburstChartProps) => {
  const { effect = 'none', options, customStyles, ...rest } = props;

  const effectConfig = resolveSunburstChartEffect(effect);

  const mergedStyles = useMemo<SunburstChartCustomStyles>(
    () => ({
      wrapper: css([effectConfig?.customStyles?.wrapper, customStyles?.wrapper]),
      chart: css([effectConfig?.customStyles?.chart, customStyles?.chart]),
    }),
    [
      effectConfig?.customStyles?.wrapper,
      effectConfig?.customStyles?.chart,
      customStyles?.wrapper,
      customStyles?.chart,
    ],
  );

  const mergedOptions = useMemo<SunburstChartOptions>(
    () => ({
      animation: true,
      ...(effect === 'none'
        ? {
            animationDuration: SUNBURST_CHART_CONFIG.animationDuration,
            animationDurationUpdate: SUNBURST_CHART_CONFIG.animationDuration,
            animationEasing: 'cubicOut' as const,
            animationEasingUpdate: 'cubicOut' as const,
          }
        : {}),
      ...effectConfig?.options,
      ...options,
    }),
    [effect, effectConfig?.options, options],
  );

  return (
    <BaseSunburstChart
      {...rest}
      effect={effect}
      options={mergedOptions}
      customStyles={mergedStyles}
    />
  );
};

export default SunburstChartEngine;
