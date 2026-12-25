import SunburstChartEngine from './engine/SunburstChartEngine';
import type { SunburstChartProps } from './SunburstChart.types';

const SunburstChart = (props: SunburstChartProps) => {
  return <SunburstChartEngine {...props} />;
};

export default SunburstChart;
