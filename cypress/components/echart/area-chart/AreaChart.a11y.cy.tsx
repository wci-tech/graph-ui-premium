import { AreaChart } from '@/components/echarts/components';

const mockData = {
  data: {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    series: [
      {
        label: 'Revenue',
        data: [30, 45, 35, 60, 55, 80],
      },
      {
        label: 'Forecast',
        data: [25, 40, 40, 50, 60, 70],
      },
    ],
  },
};

const getAreaChart = () => cy.get('[data-testid="echarts-area-chart-test-id"]');

const getRenderedChart = () => getAreaChart().find('canvas, svg').first();

describe('ECharts AreaChart — Accessibility', () => {
  it('renders visible root and chart', () => {
    cy.customMount(<AreaChart {...mockData} />);

    getAreaChart().should('be.visible');
    getRenderedChart().should('exist');
  });

  it('applies custom testId', () => {
    cy.customMount(<AreaChart {...mockData} testId="custom-area-chart" />);

    cy.get('[data-testid="custom-area-chart"]').should('exist').find('canvas, svg').should('exist');
  });

  it('exposes default appearance and effect', () => {
    cy.customMount(<AreaChart {...mockData} />);

    getAreaChart()
      .should('have.attr', 'data-appearance', 'smooth')
      .and('have.attr', 'data-effect', 'none');
  });

  it('exposes explicit appearance and effect', () => {
    cy.customMount(<AreaChart {...mockData} appearance="basic" effect="bounce" />);

    getAreaChart()
      .should('have.attr', 'data-appearance', 'basic')
      .and('have.attr', 'data-effect', 'bounce');
  });

  it('renders the download trigger by default', () => {
    cy.customMount(<AreaChart {...mockData} />);

    getRenderedChart().should('exist');
    cy.contains('Download').should('be.visible');
  });

  it('hides the download trigger when disabled', () => {
    cy.customMount(<AreaChart {...mockData} showDownload={false} />);

    getRenderedChart().should('exist');
    cy.contains('Download').should('not.exist');
  });
});
