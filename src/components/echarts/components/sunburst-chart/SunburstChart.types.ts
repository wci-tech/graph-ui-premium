import type { OptionalWithUndefined, StyleType } from '@wci-tech/core-ui-premium';
import type { EChartsOption } from 'echarts';

import type { ChartCustomStyles, DownloadPlacement } from '@/engines/engine.types';

import type { EChartsEffect } from '../../common-effects';

export type SunburstChartEffect = EChartsEffect;

export type SunburstChartItemStyle = {
  readonly color?: string;
  readonly borderColor?: string;
  readonly borderWidth?: number;
  readonly borderRadius?: number;
  readonly opacity?: number;
};

export type SunburstChartDataItem = {
  readonly name: string;
  readonly value?: number;
  readonly children?: SunburstChartDataItem[];
  readonly link?: string;
  readonly target?: string;
  readonly color?: string;
  readonly itemStyle?: SunburstChartItemStyle;
};

export type SunburstChartSeriesDefinition = {
  readonly label?: string;
  readonly name?: string;
  readonly data: SunburstChartDataItem[];
  readonly color?: string;
};

export type SunburstChartData = {
  readonly series?: SunburstChartSeriesDefinition[];
  readonly datasets?: SunburstChartSeriesDefinition[];
};

export interface SunburstChartColors {
  readonly series?: string[];
  readonly label?: string;
  readonly border?: string;
  readonly tooltipBackground?: string;
  readonly tooltipText?: string;
  readonly tooltipBorder?: string;
}

export type SunburstChartResolvedColors = Required<SunburstChartColors>;

export interface SunburstChartCustomStyles {
  readonly wrapper?: StyleType;
  readonly chart?: StyleType;
}

export type SunburstLabelRotate = 'radial' | 'tangential' | number;

export type SunburstChartOptions = EChartsOption & {
  readonly height?: number | string;
  readonly fileName?: string;
  readonly isBoxVisible?: boolean;
  readonly chartBackground?: string;
  readonly showLabels?: boolean;
  readonly boldLabels?: boolean;
  readonly labelRotate?: SunburstLabelRotate;
  readonly labelPosition?: 'inside' | 'outside';
  readonly radius?: number | string | [number | string, number | string];
  readonly sort?: null | 'desc' | 'asc' | ((a: unknown, b: unknown) => number);
  readonly nodeClick?: false | 'rootToNode' | 'link';
  readonly emphasisFocus?: 'none' | 'self' | 'series' | 'ancestor' | 'descendant';
  readonly valueSuffix?: string;
};

export interface SunburstChartProps {
  readonly data?: SunburstChartData;
  readonly series?: SunburstChartSeriesDefinition[];

  readonly colors?: SunburstChartColors;
  readonly options?: SunburstChartOptions;

  readonly chartId?: string;

  readonly effect?: SunburstChartEffect;

  readonly customStyles?: SunburstChartCustomStyles;

  readonly showDownload?: boolean;
  readonly downloadPlacement?: DownloadPlacement;
  readonly rendererCustomStyles?: ChartCustomStyles;

  readonly className?: string;
  readonly testId?: string;
}

export type SunburstChartStyleProps = OptionalWithUndefined<Pick<SunburstChartProps, 'effect'>>;
