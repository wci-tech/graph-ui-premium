import { useMemo } from 'react';

import { css } from '@emotion/react';
import type { ITheme } from '@wci-tech/core-ui-premium';
import { useTheme } from '@wci-tech/core-ui-premium';

import type { FunnelChartCrosshairPosition, FunnelChartOptions } from '../FunnelChart.types';

const getHorizontalCrosshairStyles = (top: number, color: string | undefined) => css`
  position: absolute;
  top: ${top}px;
  right: 0;
  left: 0;
  z-index: 10;
  border-top: 1px dashed ${color ?? 'currentColor'};
  pointer-events: none;
`;

const getVerticalCrosshairStyles = (left: number, color: string | undefined) => css`
  position: absolute;
  top: 0;
  bottom: 0;
  left: ${left}px;
  z-index: 10;
  border-left: 1px dashed ${color ?? 'currentColor'};
  pointer-events: none;
`;

const getWrapperStyles = (theme: ITheme, options?: FunnelChartOptions) => css`
  position: relative;
  width: 100%;
  min-width: 0;
  background-color: ${options?.chartBackground ?? 'var(--funnel-chart-bg-color, transparent)'};
  border-radius: ${options?.isBoxVisible === false ? 0 : theme.border.radius.lg};
`;

export const useStyles = (
  options: FunnelChartOptions | undefined,
  crosshair: FunnelChartCrosshairPosition,
  crosshairColor?: string,
) => {
  const { theme } = useTheme();
  return useMemo(
    () => ({
      wrapper: getWrapperStyles(theme, options),
      horizontalCrosshair: getHorizontalCrosshairStyles(crosshair.y, crosshairColor),
      verticalCrosshair: getVerticalCrosshairStyles(crosshair.x, crosshairColor),
    }),
    [theme, options, crosshair.x, crosshair.y, crosshairColor],
  );
};
