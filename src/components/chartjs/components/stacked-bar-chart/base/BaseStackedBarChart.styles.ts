import { useMemo } from 'react';

import { css } from '@emotion/react';
import type { ITheme } from '@wci-tech/core-ui-premium';
import { useTheme } from '@wci-tech/core-ui-premium';

import type { StackedBarChartOptions } from '../StackedBarChart.types';

const getWrapperStyles = (theme: ITheme, options?: StackedBarChartOptions) => css`
  position: relative;
  width: 100%;
  min-width: 0;
  background-color: ${options?.chartBackground ?? 'var(--stacked-bar-chart-bg-color, transparent)'};
  border-radius: ${options?.isBoxVisible === false ? 0 : theme.border.radius.lg};
`;

export const useStyles = (options?: StackedBarChartOptions) => {
  const { theme } = useTheme();

  return useMemo(
    () => ({
      wrapper: getWrapperStyles(theme, options),
    }),
    [theme, options],
  );
};
