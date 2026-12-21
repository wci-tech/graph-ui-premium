import { useMemo } from 'react';

import { css } from '@emotion/react';
import type { ITheme } from '@wci-tech/core-ui-premium';
import { useTheme } from '@wci-tech/core-ui-premium';

import type { ScatterLineChartOptions } from '../ScatterLineChart.types';

const getWrapperStyles = (theme: ITheme, options?: ScatterLineChartOptions) => css`
  position: relative;
  width: 100%;
  min-width: 0;
  background-color: ${options?.chartBackground ?? 'var(--scatter-line-chart-bg-color, transparent)'};
  border-radius: ${options?.isBoxVisible === false ? 0 : theme.border.radius.lg};
`;

export const useStyles = (options?: ScatterLineChartOptions) => {
    const { theme } = useTheme();

    return useMemo(
        () => ({
            wrapper: getWrapperStyles(theme, options),
        }),
        [theme, options],
    );
};
