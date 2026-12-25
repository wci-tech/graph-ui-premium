/** @jsxImportSource @emotion/react */
import { BarChart } from '@/components/chartjs/components';

const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const series = [
  { label: 'Revenue', data: [30, 45, 35, 60, 55, 80] },
  { label: 'Forecast', data: [25, 40, 40, 50, 60, 70] },
];
const mockData = { labels, data: series };
const getBarChart = () => cy.get('[data-testid="bar-chart-test-id"]');
const getRenderedChart = () => getBarChart().find('canvas').first();

describe('ChartJS BarChart — Accessibility', () => {
  it('renders visible root and chart', () => {
    cy.customMount(<BarChart {...mockData} />);
    getBarChart().should('be.visible');
    getRenderedChart().should('exist');
  });

  it('applies custom testId', () => {
    cy.customMount(<BarChart {...mockData} testId="custom-bar-chart" />);
    cy.get('[data-testid="custom-bar-chart"]').find('canvas').should('exist');
  });

  it('exposes default effect', () => {
    cy.customMount(<BarChart {...mockData} />);
    getBarChart().should('have.attr', 'data-effect', 'none');
    getRenderedChart().should('exist');
  });

  it('exposes explicit effect', () => {
    cy.customMount(<BarChart {...mockData} effect="bounce" />);
    getBarChart().should('have.attr', 'data-effect', 'bounce');
    getRenderedChart().should('exist');
  });

  it('renders the download trigger by default', () => {
    cy.customMount(<BarChart {...mockData} />);
    getRenderedChart().should('exist');
    cy.contains('Download').should('be.visible');
  });

  it('hides the download trigger when disabled', () => {
    cy.customMount(<BarChart {...mockData} showDownload={false} />);
    getRenderedChart().should('exist');
    cy.contains('Download').should('not.exist');
  });
});
