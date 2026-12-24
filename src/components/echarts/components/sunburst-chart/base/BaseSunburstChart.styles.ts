import { useMemo } from 'react';

import { css } from '@emotion/react';
import { type ITheme, useTheme } from '@wci-tech/core-ui-premium';

import type { SunburstChartOptions } from '../SunburstChart.types';

const getWrapperStyles = (theme: ITheme, options?: SunburstChartOptions) => css`
  position: relative;
  width: 100%;
  min-width: 0;
  background-color: ${options?.chartBackground ?? 'var(--sunburst-chart-bg-color, transparent)'};
  border-radius: ${options?.isBoxVisible === false ? 0 : theme.border.radius.lg};
`;

export const useStyles = (options?: SunburstChartOptions) => {
  const { theme } = useTheme();

  return useMemo(() => ({ wrapper: getWrapperStyles(theme, options) }), [theme, options]);
};
