import { LineChart } from '@/components/echarts/components';

const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const series = [
  { label: 'Revenue', data: [30, 45, 35, 60, 55, 80] },
  { label: 'Forecast', data: [25, 40, 40, 50, 60, 70] },
];
const mockData = { data: { labels, series } };
const getLineChart = () => cy.get('[data-testid="echarts-line-chart-test-id"]');
const getRenderedChart = () => getLineChart().find('canvas, svg').first();

describe('ECharts LineChart — Accessibility', () => {
  it('renders visible root and chart', () => {
    cy.customMount(<LineChart {...mockData} />);
    getLineChart().should('be.visible');
    getRenderedChart().should('exist');
  });

  it('applies custom testId', () => {
    cy.customMount(<LineChart {...mockData} testId="custom-line-chart" />);
    cy.get('[data-testid="custom-line-chart"]').find('canvas, svg').should('exist');
  });

  it('exposes default appearance and effect', () => {
    cy.customMount(<LineChart {...mockData} />);
    getLineChart()
      .should('have.attr', 'data-appearance', 'solid')
      .and('have.attr', 'data-effect', 'none');
  });

  it('exposes explicit appearance and effect', () => {
    cy.customMount(<LineChart {...mockData} appearance="dashed" effect="bounce" />);
    getLineChart()
      .should('have.attr', 'data-appearance', 'dashed')
      .and('have.attr', 'data-effect', 'bounce');
  });

  it('renders the download trigger by default', () => {
    cy.customMount(<LineChart {...mockData} />);
    getRenderedChart().should('exist');
    cy.contains('Download').should('be.visible');
  });

  it('hides the download trigger when disabled', () => {
    cy.customMount(<LineChart {...mockData} showDownload={false} />);
    getRenderedChart().should('exist');
    cy.contains('Download').should('not.exist');
  });
});
