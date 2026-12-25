/** @jsxImportSource @emotion/react */
import { DoughnutChart } from '@/components/echarts/components';

const labels = ['Revenue', 'Costs', 'Profit'];
const series = [
  { label: 'Current', data: [45, 30, 25] },
  { label: 'Previous', data: [40, 35, 25] },
];
const mockData = { data: { labels, series } };
const getChart = () => cy.get('[data-testid="echarts-doughnut-chart-test-id"]');
const getRenderedChart = () => getChart().find('canvas, svg').first();

describe('ECharts DoughnutChart — a11y', () => {
  it('renders visible root and chart', () => {
    cy.customMount(<DoughnutChart {...mockData} />);
    getChart().should('be.visible');
    getRenderedChart().should('exist');
  });
  it('applies custom testId', () => {
    cy.customMount(<DoughnutChart {...mockData} testId="custom-doughnut" />);
    cy.get('[data-testid="custom-doughnut"]').find('canvas, svg').should('exist');
  });
  it('exposes default effect', () => {
    cy.customMount(<DoughnutChart {...mockData} />);
    getChart().should('have.attr', 'data-effect', 'none');
  });
  it('shows download by default', () => {
    cy.customMount(<DoughnutChart {...mockData} />);
    getRenderedChart().should('exist');
    cy.contains('Download').should('be.visible');
  });
  it('hides download when disabled', () => {
    cy.customMount(<DoughnutChart {...mockData} showDownload={false} />);
    getRenderedChart().should('exist');
    cy.contains('Download').should('not.exist');
  });
});
