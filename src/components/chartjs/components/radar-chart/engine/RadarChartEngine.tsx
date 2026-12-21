/** @jsxImportSource @emotion/react */

import { useMemo } from 'react';

import { css } from '@emotion/react';
import { compactObject } from '@wci-tech/core-ui-premium';

import BaseRadarChart from '../base/BaseRadarChart';
import type {
  RadarChartCustomStyles,
  RadarChartOptions,
  RadarChartProps,
} from '../RadarChart.types';

import { resolveRadarChartEffect } from './radarChartResolveEffect';

export const RadarChartEngine = (props: RadarChartProps) => {
  const {
    effect = 'none',
    options,
    customStyles,
    rendererCustomStyles,
    showDownload,
    downloadPlacement,
    className,
    testId,
    ...rest
  } = props;

  const effectConfig = resolveRadarChartEffect(effect);

  const mergedStyles = useMemo(
    (): RadarChartCustomStyles => ({
      wrapper: css([effectConfig?.customStyles?.wrapper, customStyles?.wrapper]),
      chart: css([effectConfig?.customStyles?.chart, customStyles?.chart]),
    }),
    [effectConfig, customStyles],
  );

  const mergedOptions = useMemo<RadarChartOptions>(
    () => ({
      ...effectConfig?.options,
      ...options,
      ...((options as Record<string, unknown> | undefined)?.['animation'] === false ||
      (options?.animation === undefined &&
        (effectConfig?.options as Record<string, unknown> | undefined)?.['animation'] === false)
        ? {}
        : {
            animation: {
              ...effectConfig?.options?.animation,
              ...options?.animation,
            },
          }),
    }),
    [options, effectConfig?.options],
  );

  const baseRadarChartProps = compactObject({
    ...rest,
    effect,
    options: mergedOptions,
    customStyles: mergedStyles,
    rendererCustomStyles,
    showDownload,
    downloadPlacement,
    className,
    testId,
  });

  return <BaseRadarChart {...baseRadarChartProps} />;
};

export default RadarChartEngine;
