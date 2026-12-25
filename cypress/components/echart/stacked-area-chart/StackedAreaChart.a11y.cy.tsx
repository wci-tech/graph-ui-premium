/** @jsxImportSource @emotion/react */
import StackedAreaChart from '@/components/echarts/components/stacked-area-chart/StackedAreaChart';

const labels = ['Jan', 'Feb', 'Mar'];
const series = [
  { label: 'Sales', data: [12, 24, 18] },
  { label: 'Revenue', data: [8, 16, 22] },
];
const mockData = { data: { labels, series } };
const getChart = () => cy.get('[data-testid="echarts-stacked-area-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('StackedAreaChart — Accessibility', () => {
  it('renders the chart', () => {
    cy.customMount(<StackedAreaChart {...mockData} />);
    getChart().should('be.visible');
    getCanvas().should('be.visible');
  });

  it('supports custom test ID', () => {
    cy.customMount(<StackedAreaChart {...mockData} testId="custom-stacked-area" />);
    cy.get('[data-testid=custom-stacked-area]').should('be.visible');
  });

  it('uses default appearance and effect', () => {
    cy.customMount(<StackedAreaChart {...mockData} />);
    getChart()
      .should('have.attr', 'data-appearance', 'smooth')
      .and('have.attr', 'data-effect', 'none');
  });

  it('supports explicit appearance and effect', () => {
    cy.customMount(<StackedAreaChart {...mockData} appearance="basic" effect="bounce" />);
    getChart()
      .should('have.attr', 'data-appearance', 'basic')
      .and('have.attr', 'data-effect', 'bounce');
  });

  it('shows download by default', () => {
    cy.customMount(<StackedAreaChart {...mockData} />);
    getChart().contains('Download').should('exist');
  });

  it('hides download when disabled', () => {
    cy.customMount(<StackedAreaChart {...mockData} showDownload={false} />);
    getCanvas().should('exist');
    getChart().contains('Download').should('not.exist');
  });
});
