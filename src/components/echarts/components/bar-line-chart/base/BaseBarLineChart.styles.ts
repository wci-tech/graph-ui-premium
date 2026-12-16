import { useMemo } from 'react';

import { css } from '@emotion/react';
import type { ITheme } from '@wci-tech/core-ui-premium';
import { useTheme } from '@wci-tech/core-ui-premium';

import type { BarLineChartOptions } from '../BarLineChart.types';

const getWrapperStyles = (theme: ITheme, options?: BarLineChartOptions) => css`
  position: relative;
  width: 100%;
  min-width: 0;

  background-color: ${options?.chartBackground ?? 'var(--bar-line-chart-bg-color, transparent)'};

  border-radius: ${options?.isBoxVisible === false ? 0 : theme.border.radius.lg};
`;

export const useStyles = (options?: BarLineChartOptions) => {
  const { theme } = useTheme();

  return useMemo(
    () => ({
      wrapper: getWrapperStyles(theme, options),
    }),
    [theme, options],
  );
};
