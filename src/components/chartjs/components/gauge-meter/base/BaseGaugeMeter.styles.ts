import { useMemo } from 'react';

import { css } from '@emotion/react';
import type { ITheme } from '@wci-tech/core-ui-premium';
import { useTheme } from '@wci-tech/core-ui-premium';

import type { GaugeMeterOptions } from '../GaugeMeter.types';

import { GAUGE_METER_CONFIG } from './BaseGaugeMeter.constants';

const getWrapperStyles = (theme: ITheme, options?: GaugeMeterOptions) => css`
  position: relative;
  width: 100%;
  min-width: 0;
  background-color: ${options?.chartBackground ?? 'var(--gauge-meter-bg-color, transparent)'};
  border-radius: ${options?.isBoxVisible === false ? 0 : theme.border.radius.lg};
`;

const chart = css`
  width: 100%;
  min-width: 0;
`;

const score = css`
  padding: 4px 12px 16px;
  min-height: ${GAUGE_METER_CONFIG.scoreSpace}px;
  box-sizing: border-box;
  text-align: center;
  overflow-wrap: anywhere;
`;

const getScoreValueStyles = (boldScore: boolean) => css`
  margin-bottom: ${GAUGE_METER_CONFIG.scoreMarginBottom}px;
  font-size: ${GAUGE_METER_CONFIG.scoreFontSize}px;
  font-weight: ${boldScore ? 700 : 400};
  line-height: 1.15;
  font-variant-numeric: tabular-nums;
`;

const scoreLabel = css`
  font-size: 14px;
  font-weight: 400;
  line-height: 1.2;
`;

export const useStyles = (options?: GaugeMeterOptions) => {
  const { theme } = useTheme();

  return useMemo(
    () => ({
      wrapper: getWrapperStyles(theme, options),
      chart,
      score,
      scoreValue: getScoreValueStyles(options?.boldScore ?? true),
      scoreLabel,
    }),
    [theme, options],
  );
};
