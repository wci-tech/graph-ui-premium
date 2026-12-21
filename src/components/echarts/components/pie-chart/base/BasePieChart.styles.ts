import { useMemo } from 'react';

import { css } from '@emotion/react';
import type { ITheme } from '@wci-tech/core-ui-premium';
import { useTheme } from '@wci-tech/core-ui-premium';

import type { CrosshairStyleProps, PieChartOptions } from '../PieChart.types';

import { PIE_CHART_CONFIG } from './BasePieChart.constants';

const getWrapperStyles = (theme: ITheme, options?: PieChartOptions) => css`
  position: relative;
  width: 100%;
  min-width: 0;
  background-color: ${options?.chartBackground ?? 'var(--pie-chart-bg-color, transparent)'};
  border-radius: ${options?.isBoxVisible === false ? 0 : theme.border.radius.lg};
`;

const getCrosshairStyles = ({ x, y, left, top, width, height, color }: CrosshairStyleProps) => ({
  horizontal: css`
    position: absolute;
    top: ${y}px;
    left: ${left}px;
    width: ${width}px;
    z-index: 10;
    border-top: ${PIE_CHART_CONFIG.crosshairWidth}px dashed ${color};
    pointer-events: none;
  `,
  vertical: css`
    position: absolute;
    top: ${top}px;
    height: ${height}px;
    left: ${x}px;
    z-index: 10;
    border-left: ${PIE_CHART_CONFIG.crosshairWidth}px dashed ${color};
    pointer-events: none;
  `,
});

export const useStyles = (options?: PieChartOptions) => {
  const { theme } = useTheme();

  return useMemo(
    () => ({
      wrapper: getWrapperStyles(theme, options),
      getCrosshairStyles,
    }),
    [theme, options],
  );
};
