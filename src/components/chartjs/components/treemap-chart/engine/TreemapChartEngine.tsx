/** @jsxImportSource @emotion/react */

import { useMemo } from 'react';

import { css } from '@emotion/react';
import { compactObject } from '@wci-tech/core-ui-premium';

import BaseTreemapChart from '../base/BaseTreemapChart';
import type {
  TreemapChartCustomStyles,
  TreemapChartOptions,
  TreemapChartProps,
} from '../TreemapChart.types';

import { resolveTreemapChartEffect } from './treemapChartResolveEffect';

/**
 * Applies the registered animation effect and merges consumer options and
 * styles. Explicit consumer options take precedence over effect defaults.
 */
export const TreemapChartEngine = (props: TreemapChartProps) => {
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

  const effectConfig = resolveTreemapChartEffect(effect);

  const mergedStyles = useMemo<TreemapChartCustomStyles>(
    () => ({
      wrapper: css([effectConfig?.customStyles?.wrapper, customStyles?.wrapper]),
      chart: css([effectConfig?.customStyles?.chart, customStyles?.chart]),
    }),
    [effectConfig?.customStyles?.chart, effectConfig?.customStyles?.wrapper, customStyles],
  );

  const mergedOptions = useMemo<TreemapChartOptions>(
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
    [effectConfig?.options, options],
  );

  return (
    <BaseTreemapChart
      {...compactObject({
        ...rest,
        effect,
        options: mergedOptions,
        customStyles: mergedStyles,
        rendererCustomStyles,
        showDownload,
        downloadPlacement,
        className,
        testId,
      })}
    />
  );
};

export default TreemapChartEngine;
