import { useMemo } from 'react';

import { css } from '@emotion/react';
import type { ITheme } from '@wci-tech/core-ui-premium';
import { useTheme } from '@wci-tech/core-ui-premium';

import type { GaugeMeterOptions } from '../GaugeMeter.types';

const getWrapperStyles = (theme: ITheme, options?: GaugeMeterOptions) => css`
  position: relative;
  width: 100%;
  min-width: 0;
  background-color: ${options?.chartBackground ?? 'var(--gauge-meter-bg-color, transparent)'};
  border-radius: ${options?.isBoxVisible === false ? 0 : theme.border.radius.lg};
`;

export const useStyles = (options?: GaugeMeterOptions) => {
  const { theme } = useTheme();

  return useMemo(() => ({ wrapper: getWrapperStyles(theme, options) }), [theme, options]);
};
