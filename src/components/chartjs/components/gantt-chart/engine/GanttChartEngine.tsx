/** @jsxImportSource @emotion/react */

import { useMemo } from 'react';

import { css } from '@emotion/react';
import { compactObject } from '@wci-tech/core-ui-premium';

import BaseGanttChart from '../base/BaseGanttChart';
import type {
  GanttChartCustomStyles,
  GanttChartOptions,
  GanttChartProps,
} from '../GanttChart.types';

import { resolveGanttChartEffect } from './ganttChartResolveEffect';
import { registerGanttChart } from './registerGanttChart';

registerGanttChart();

export const GanttChartEngine = (props: GanttChartProps) => {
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

  const effectConfig = resolveGanttChartEffect(effect);

  const mergedStyles = useMemo<GanttChartCustomStyles>(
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

  const mergedOptions = useMemo<GanttChartOptions>(
    () => ({
      ...effectConfig?.options,
      ...options,
      animation: {
        ...effectConfig?.options?.animation,
        ...options?.animation,
      },
    }),
    [options, effectConfig?.options],
  );

  const baseGanttChartProps = compactObject({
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

  return <BaseGanttChart {...baseGanttChartProps} />;
};

export default GanttChartEngine;
