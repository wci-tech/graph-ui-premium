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

describe('ECharts BarLineChart — Accessibility', () => {
  it('renders visible root and chart', () => {
    cy.customMount(<BarLineChart {...mockData} />);
    getChart().should('be.visible');
    getRenderedChart().should('exist');
  });
  it('applies custom testId', () => {
    cy.customMount(<BarLineChart {...mockData} testId="custom-bar-line" />);
    cy.get('[data-testid="custom-bar-line"]').find('canvas, svg').should('exist');
  });
  it('exposes default appearance and effect', () => {
    cy.customMount(<BarLineChart {...mockData} />);
    getChart().should('have.attr', 'data-appearance', 'smooth');
    getChart().should('have.attr', 'data-effect', 'none');
  });
  it('exposes explicit appearance and effect', () => {
    cy.customMount(<BarLineChart {...mockData} appearance="basic" effect="bounce" />);
    getChart().should('have.attr', 'data-appearance', 'basic');
    getChart().should('have.attr', 'data-effect', 'bounce');
  });
  it('renders download by default', () => {
    cy.customMount(<BarLineChart {...mockData} />);
    getRenderedChart().should('exist');
    cy.contains('Download').should('be.visible');
  });
  it('hides download when disabled', () => {
    cy.customMount(<BarLineChart {...mockData} showDownload={false} />);
    getRenderedChart().should('exist');
    cy.contains('Download').should('not.exist');
  });
});
