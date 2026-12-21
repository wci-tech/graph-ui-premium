import { useMemo } from 'react';

import { css } from '@emotion/react';
import type { ITheme } from '@wci-tech/core-ui-premium';
import { useTheme } from '@wci-tech/core-ui-premium';

import type { CrosshairStyleProps, RadarChartOptions } from '../RadarChart.types';

import { RADAR_CHART_CONFIG } from './BaseRadarChart.constants';

const getWrapperStyles = (theme: ITheme, options?: RadarChartOptions) => css`
  position: relative;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  background-color: ${options?.chartBackground ?? 'transparent'};
  border-radius: ${options?.isBoxVisible === false ? 0 : theme.border.radius.lg};
  padding: ${options?.isBoxVisible === false ? 0 : theme.spacing.get(24)};
`;

const getCrosshairStyles = ({ x, y, left, top, width, height, color }: CrosshairStyleProps) => ({
  horizontal: css`
    position: absolute;
    top: ${y}px;
    left: ${left}px;
    width: ${width}px;
    z-index: 10;
    border-top: ${RADAR_CHART_CONFIG.crosshairWidth}px dashed ${color};
    pointer-events: none;
  `,
  vertical: css`
    position: absolute;
    top: ${top}px;
    height: ${height}px;
    left: ${x}px;
    z-index: 10;
    border-left: ${RADAR_CHART_CONFIG.crosshairWidth}px dashed ${color};
    pointer-events: none;
  `,
});

export const useStyles = (options?: RadarChartOptions) => {
  const { theme } = useTheme();

  return useMemo(
    () => ({
      wrapper: getWrapperStyles(theme, options),
      getCrosshairStyles,
    }),
    [theme, options],
  );
};
