import { isObject, isString } from '@wci-tech/core-ui-premium';
import type {
  BarSeriesOption,
  EChartsOption,
  XAXisComponentOption,
  YAXisComponentOption,
} from 'echarts';

import type { EChartsDefinition } from '@/components/echarts/ECharts.types';

import type { GanttChartDefinition, GanttChartResolvedTask } from './base/BaseGanttChart.utils';
import { GANTT_CHART_CONFIG } from './base/BaseGanttChart.constants';

const toTimestamp = (value: string | number | Date): number => {
  if (value instanceof Date) {
    return value.getTime();
  }

  return isString(value) ? new Date(value).getTime() : value;
};

const formatDate = (value: number): string =>
  new Date(value).toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  });

const formatMonth = (value: number): string =>
  new Date(value).toLocaleDateString([], {
    month: 'short',
    year: 'numeric',
  });

const formatAxisDate = (value: number, timeUnit: 'day' | 'week' | 'month'): string =>
  timeUnit === 'month' ? formatMonth(value) : formatDate(value);

const getTimeBounds = (
  tasks: GanttChartResolvedTask[],
): {
  readonly min?: number;
  readonly max?: number;
} => {
  if (tasks.length === 0) {
    return {};
  }

  const values = tasks.flatMap((task) => [toTimestamp(task.start), toTimestamp(task.end)]);

  const min = Math.min(...values);
  const max = Math.max(...values);
  const buffer =
    max === min
      ? GANTT_CHART_CONFIG.dayMilliseconds
      : (max - min) * GANTT_CHART_CONFIG.boundsBufferRatio;

  return {
    min: min - buffer,
    max: max + buffer,
  };
};

const createXAxis = ({
  tasks,
  colors,
  timeUnit,
  boldLabels,
}: {
  readonly tasks: GanttChartResolvedTask[];
  readonly colors: GanttChartDefinition['ganttChartColors'];
  readonly timeUnit: 'day' | 'week' | 'month';
  readonly boldLabels: boolean;
}): XAXisComponentOption => {
  const { min, max } = getTimeBounds(tasks);

  return {
    type: 'value',
    ...(min !== undefined ? { min } : {}),
    ...(max !== undefined ? { max } : {}),
    splitNumber: GANTT_CHART_CONFIG.maxTicksLimit,
    // The native value axis uses numeric timestamps; keep the minimum
    // tick spacing consistent with the selected calendar unit.
    minInterval:
      (timeUnit === 'month' ? 28 : timeUnit === 'week' ? 7 : 1) *
      GANTT_CHART_CONFIG.dayMilliseconds,
    axisLine: {
      show: true,
      lineStyle: {
        color: colors.axisLine,
        width: GANTT_CHART_CONFIG.axisLineWidth,
      },
    },
    axisTick: {
      show: true,
      lineStyle: {
        color: colors.axisLine,
      },
    },
    axisLabel: {
      color: colors.axisText,
      margin: GANTT_CHART_CONFIG.axisLabelMargin,
      fontSize: GANTT_CHART_CONFIG.axisLabelFontSize,
      fontWeight: boldLabels ? 'bold' : 'normal',
      hideOverlap: true,
      formatter: (value: number) => formatAxisDate(value, timeUnit),
    },
    splitLine: {
      show: true,
      lineStyle: {
        color: colors.grid,
      },
    },
  };
};

const createYAxis = ({
  tasks,
  colors,
  boldLabels,
}: {
  readonly tasks: GanttChartResolvedTask[];
  readonly colors: GanttChartDefinition['ganttChartColors'];
  readonly boldLabels: boolean;
}): YAXisComponentOption => ({
  type: 'category',
  data: tasks.map((task) => task.label),
  inverse: true,
  axisLine: {
    show: true,
    lineStyle: {
      color: colors.axisLine,
      width: GANTT_CHART_CONFIG.axisLineWidth,
    },
  },
  axisTick: {
    show: false,
  },
  axisLabel: {
    show: true,
    color: colors.axisText,
    fontWeight: boldLabels ? 'bold' : 'normal',
    margin: GANTT_CHART_CONFIG.taskLabelMargin,
    fontSize: GANTT_CHART_CONFIG.axisLabelFontSize,
    width: GANTT_CHART_CONFIG.taskLabelWidth,
    overflow: 'truncate',
    align: 'right',
  },
});

const createPlaceholderSeries = (tasks: GanttChartResolvedTask[]): BarSeriesOption => ({
  id: 'gantt-placeholder',
  name: 'Placeholder',
  type: 'bar',
  stack: 'gantt',
  silent: true,
  barMaxWidth: GANTT_CHART_CONFIG.barMaxWidth,
  barCategoryGap: GANTT_CHART_CONFIG.barCategoryGap,
  itemStyle: {
    color: 'transparent',
    borderColor: 'transparent',
  },
  emphasis: {
    disabled: true,
  },
  data: tasks.map((task) => toTimestamp(task.start)),
});

const createDurationSeries = (tasks: GanttChartResolvedTask[]): BarSeriesOption => ({
  id: 'gantt-duration',
  name: 'Project Roadmap',
  type: 'bar',
  stack: 'gantt',
  barMaxWidth: GANTT_CHART_CONFIG.barMaxWidth,
  barCategoryGap: GANTT_CHART_CONFIG.barCategoryGap,
  itemStyle: {
    borderRadius: GANTT_CHART_CONFIG.borderRadius,
    color: (params) => tasks[params.dataIndex]?.color,
  },
  data: tasks.map((task) => toTimestamp(task.end) - toTimestamp(task.start)),
});

export const getGanttConfig = (definition: EChartsDefinition): EChartsOption => {
  const resolvedDefinition = definition as unknown as GanttChartDefinition;
  const { data: tasks, ganttChartColors: colors, ganttChartOptions: options } = resolvedDefinition;

  if (!colors || colors.series.length === 0) {
    return {};
  }

  const timeUnit = options?.timeUnit ?? GANTT_CHART_CONFIG.defaultTimeUnit;

  return {
    animation: true,
    animationDuration: GANTT_CHART_CONFIG.animationDuration,
    animationDurationUpdate: GANTT_CHART_CONFIG.animationDuration,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicOut',
    grid: {
      left: GANTT_CHART_CONFIG.grid.left,
      right: GANTT_CHART_CONFIG.grid.right,
      top: GANTT_CHART_CONFIG.grid.top,
      bottom: GANTT_CHART_CONFIG.grid.bottom,
      containLabel: true,
    },
    tooltip: {
      trigger: 'item',
      backgroundColor: colors.tooltipBackground,
      borderColor: colors.tooltipBorder,
      borderWidth: GANTT_CHART_CONFIG.tooltipBorderWidth,
      textStyle: {
        color: colors.tooltipText,
      },
      formatter: (params: unknown) => {
        const item = Array.isArray(params) ? params[0] : params;

        if (!isObject(item)) {
          return '';
        }

        const dataIndex = Number(item['dataIndex']);
        const task = tasks[dataIndex];

        if (!task) {
          return '';
        }

        const label = task.label.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const start = new Date(toTimestamp(task.start)).toLocaleDateString();
        const end = new Date(toTimestamp(task.end)).toLocaleDateString();

        return `${label}<br />Duration: ${start} - ${end}`;
      },
    },
    xAxis: createXAxis({
      tasks,
      colors,
      timeUnit,
      boldLabels: options?.boldLabels ?? false,
    }),
    yAxis: createYAxis({
      tasks,
      colors,
      boldLabels: options?.boldLabels ?? false,
    }),
    dataZoom: [
      {
        type: 'slider',
        show: false,
        // Offset and duration are stacked values; filtering either may hide a visible task.
        filterMode: 'none',
        start: 0,
        end: 100,
      },
    ],
    series: [createPlaceholderSeries(tasks), createDurationSeries(tasks)],
  };
};
