import { useState } from 'react';
import { BarLineChart } from '@/components/echarts/components';
import type { BarLineChartProps } from '@/components/echarts/components/bar-line-chart/BarLineChart.types';

const labels = ['Jan', 'Feb', 'Mar', 'Apr'];
const series = [
  { label: 'Sales', type: 'bar' as const, data: [30, 45, 35, 60] },
  { label: 'Trend', type: 'line' as const, data: [25, 40, 40, 50] },
];
const mockData: BarLineChartProps = { data: { labels, series } };
const getChart = () => cy.get('[data-testid="echarts-bar-line-chart-test-id"]');
const getRenderedChart = () => getChart().find('canvas, svg').first();

const ToggleChart = () => {
  const [mounted, setMounted] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setMounted(!mounted)}>
        Toggle chart
      </button>
      {mounted && <BarLineChart {...mockData} />}
    </>
  );
};

describe('ECharts BarLineChart — Interaction', () => {
  it('handles pointer interactions', () => {
    cy.customMount(<BarLineChart {...mockData} options={{ crosshair: true }} />);
    getRenderedChart().trigger('mousemove', { clientX: 100, clientY: 100, force: true });
    getRenderedChart().click('center', { force: true });
    getRenderedChart().trigger('mouseout', { force: true });
    getChart().should('exist');
  });
  it('handles interaction with trend points disabled', () => {
    cy.customMount(<BarLineChart {...mockData} showTrendPoints={false} />);
    getRenderedChart().click('center', { force: true });
    getChart().should('exist');
  });
  it('unmounts and remounts the chart', () => {
    cy.customMount(<ToggleChart />);
    getRenderedChart().should('exist');
    cy.contains('button', 'Toggle chart').click();
    getChart().should('not.exist');
    cy.contains('button', 'Toggle chart').click();
    getRenderedChart().should('exist');
  });
});
