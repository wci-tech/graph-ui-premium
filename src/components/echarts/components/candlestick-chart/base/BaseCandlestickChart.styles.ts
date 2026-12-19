import { useMemo } from 'react';

import { css } from '@emotion/react';
import type { ITheme } from '@wci-tech/core-ui-premium';
import { isString, useTheme } from '@wci-tech/core-ui-premium';

import type { CandlestickChartOptions } from '../CandlestickChart.types';

const getWrapperStyles = (theme: ITheme, options?: CandlestickChartOptions) => css`
  position: relative;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  background-color: ${options?.chartBackground ??
  (isString(options?.backgroundColor)
    ? options.backgroundColor
    : 'var(--candlestick-chart-bg-color, transparent)')};
  border-radius: ${options?.isBoxVisible === false ? 0 : theme.border.radius.lg};
`;

export const useStyles = (options?: CandlestickChartOptions) => {
  const { theme } = useTheme();

  return useMemo(
    () => ({
      wrapper: getWrapperStyles(theme, options),
    }),
    [theme, options],
  );
};
