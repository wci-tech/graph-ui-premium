import { css } from '@emotion/react';
import { useTheme } from '@wci-tech/core-ui-premium';

import type { AreaChartOptions } from '../AreaChart.types';

export const useStyles = (options?: AreaChartOptions) => {
  const { theme } = useTheme();

  return {
    wrapper: css`
      border-radius: ${options?.isBoxVisible === false ? 0 : theme.border.radius.lg};
    `,
  };
};
