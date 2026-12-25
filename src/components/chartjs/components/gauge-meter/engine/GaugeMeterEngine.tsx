/** @jsxImportSource @emotion/react */

import { useMemo } from 'react';

import { css } from '@emotion/react';
import { compactObject } from '@wci-tech/core-ui-premium';

import BaseGaugeMeter from '../base/BaseGaugeMeter';
import { GAUGE_METER_CONFIG } from '../base/BaseGaugeMeter.constants';
import type {
  GaugeMeterCustomStyles,
  GaugeMeterOptions,
  GaugeMeterProps,
} from '../GaugeMeter.types';

import { resolveGaugeMeterEffect } from './gaugeMeterResolveEffect';

export const GaugeMeterEngine = (props: GaugeMeterProps) => {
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

  const effectConfig = resolveGaugeMeterEffect(effect);

  const mergedStyles = useMemo<GaugeMeterCustomStyles>(
    () => ({
      wrapper: css([effectConfig?.customStyles?.wrapper, customStyles?.wrapper]),
      chart: css([effectConfig?.customStyles?.chart, customStyles?.chart]),
      score: css(customStyles?.score),
      scoreValue: css(customStyles?.scoreValue),
      scoreLabel: css(customStyles?.scoreLabel),
    }),
    [effectConfig?.customStyles, customStyles],
  );

  const mergedOptions = useMemo<GaugeMeterOptions>(
    () => ({
      ...effectConfig?.options,
      ...options,

      ...((options as Record<string, unknown> | undefined)?.['animation'] === false ||
      (options?.animation === undefined &&
        (effectConfig?.options as Record<string, unknown> | undefined)?.['animation'] === false)
        ? {}
        : {
            animation: {
              ...(effect === 'none'
                ? {
                    duration: GAUGE_METER_CONFIG.animationDuration,
                    easing: 'easeOutCubic' as const,
                    animateRotate: true,
                    animateScale: false,
                  }
                : {}),
              ...effectConfig?.options?.animation,
              ...options?.animation,
            },
          }),
    }),
    [effect, effectConfig?.options, options],
  );

  const baseGaugeMeterProps = compactObject({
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

  return <BaseGaugeMeter {...baseGaugeMeterProps} />;
};

export default GaugeMeterEngine;
