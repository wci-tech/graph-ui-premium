/** @jsxImportSource @emotion/react */
import { PieChart } from '@/components/chartjs/components';

const labels = ['Revenue', 'Costs', 'Profit'];
const mockData = { labels, data: [45, 30, 25] };
const getChart = () => cy.get('[data-testid="pie-chart-test-id"]');
const getRenderedChart = () => getChart().find('canvas').first();

describe('ChartJS PieChart — a11y', () => {
  it('renders visible root and chart', () => {
    cy.customMount(<PieChart {...mockData} />);
    getChart().should('be.visible');
    getRenderedChart().should('exist');
  });
  it('applies custom testId', () => {
    cy.customMount(<PieChart {...mockData} testId="custom-pie" />);
    cy.get('[data-testid="custom-pie"]').find('canvas, svg').should('exist');
  });
  it('exposes default effect', () => {
    cy.customMount(<PieChart {...mockData} />);
    getChart().should('have.attr', 'data-effect', 'none');
  });
  it('shows download by default', () => {
    cy.customMount(<PieChart {...mockData} />);
    getRenderedChart().should('exist');
    cy.contains('Download').should('be.visible');
  });
  it('hides download when disabled', () => {
    cy.customMount(<PieChart {...mockData} showDownload={false} />);
    getRenderedChart().should('exist');
    cy.contains('Download').should('not.exist');
  });
});
