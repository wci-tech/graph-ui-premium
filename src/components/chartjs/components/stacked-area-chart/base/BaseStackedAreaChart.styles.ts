import { useMemo } from 'react';

import { css } from '@emotion/react';
import type { ITheme } from '@wci-tech/core-ui-premium';
import { useTheme } from '@wci-tech/core-ui-premium';

import type { StackedAreaChartOptions } from '../StackedAreaChart.types';

const getWrapperStyles = (theme: ITheme, options?: StackedAreaChartOptions) => css`
  position: relative;
  width: 100%;
  min-width: 0;
  background-color: ${options?.chartBackground ??
  'var(--stacked-area-chart-bg-color, transparent)'};
  border-radius: ${options?.isBoxVisible === false ? 0 : theme.border.radius.lg};
`;

export const useStyles = (options?: StackedAreaChartOptions) => {
  const { theme } = useTheme();

  return useMemo(
    () => ({
      wrapper: getWrapperStyles(theme, options),
    }),
    [theme, options],
  );
};
