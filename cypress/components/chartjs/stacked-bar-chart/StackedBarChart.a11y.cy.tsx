/** @jsxImportSource @emotion/react */
import StackedBarChart from '@/components/chartjs/components/stacked-bar-chart/StackedBarChart';

const labels = ['Jan', 'Feb', 'Mar'];
const series = [
  { label: 'Sales', data: [12, 24, 18] },
  { label: 'Revenue', data: [8, 16, 22] },
];
const mockData = { labels, data: series };
const getChart = () => cy.get('[data-testid="stacked-bar-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('StackedBarChart — Accessibility', () => {
  it('renders the chart', () => {
    cy.customMount(<StackedBarChart {...mockData} />);
    getChart().should('be.visible');
    getCanvas().should('be.visible');
  });

  it('supports custom test ID', () => {
    cy.customMount(<StackedBarChart {...mockData} testId="custom-stacked-area" />);
    cy.get('[data-testid=custom-stacked-area]').should('be.visible');
  });

  it('shows download by default', () => {
    cy.customMount(<StackedBarChart {...mockData} />);
    getChart().contains('Download').should('exist');
  });

  it('hides download when disabled', () => {
    cy.customMount(<StackedBarChart {...mockData} showDownload={false} />);
    getCanvas().should('exist');
    getChart().contains('Download').should('not.exist');
  });
});
