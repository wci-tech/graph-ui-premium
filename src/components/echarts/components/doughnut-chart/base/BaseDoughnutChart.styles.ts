import { useMemo } from 'react';

import { css } from '@emotion/react';
import type { ITheme } from '@wci-tech/core-ui-premium';
import { useTheme } from '@wci-tech/core-ui-premium';

import type { DoughnutChartOptions } from '../DoughnutChart.types';

const getWrapperStyles = (theme: ITheme, options?: DoughnutChartOptions) => css`
  position: relative;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  background-color: ${options?.chartBackground ??
  (typeof options?.backgroundColor === 'string' ? options.backgroundColor : 'transparent')};
  border-radius: ${options?.isBoxVisible === false ? 0 : theme.border.radius.lg};
`;

export const useStyles = (options?: DoughnutChartOptions) => {
  const { theme } = useTheme();

  return useMemo(
    () => ({
      wrapper: getWrapperStyles(theme, options),
    }),
    [theme, options],
  );
};
