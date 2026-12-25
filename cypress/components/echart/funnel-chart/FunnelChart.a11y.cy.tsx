import { FunnelChart } from '@/components/echarts/components';

const labels = ['Visitors', 'Leads', 'Qualified', 'Customers'];
const values = [100, 75, 50, 25];

const mockData = {
  data: {
    labels,
    series: [{ label: 'Conversion', data: values }],
  },
};

const getFunnelChart = () => cy.get('[data-testid="echarts-funnel-chart-test-id"]');

const getRenderedChart = () => getFunnelChart().find('canvas, svg').first();

const getDownload = () => cy.get('[data-testid="chart-download-popover"]');

describe('ECharts FunnelChart — Accessibility', () => {
  it('renders visible root and chart', () => {
    cy.customMount(<FunnelChart {...mockData} />);

    getFunnelChart().should('be.visible');
    getRenderedChart().should('exist');
  });

  it('applies custom testId', () => {
    cy.customMount(<FunnelChart {...mockData} testId="custom-funnel-chart" />);

    cy.get('[data-testid="custom-funnel-chart"]')
      .should('be.visible')
      .find('canvas, svg')
      .should('exist');
  });

  it('exposes default effect', () => {
    cy.customMount(<FunnelChart {...mockData} />);

    getFunnelChart().should('have.attr', 'data-effect', 'none');
  });

  it('exposes explicit effect', () => {
    cy.customMount(<FunnelChart {...mockData} effect="bounce" />);

    getFunnelChart().should('have.attr', 'data-effect', 'bounce');
  });

  it('renders download by default', () => {
    cy.customMount(<FunnelChart {...mockData} />);

    getRenderedChart().should('exist');
    getDownload().should('be.visible');
  });

  it('hides download when disabled', () => {
    cy.customMount(<FunnelChart {...mockData} showDownload={false} />);

    getRenderedChart().should('exist');

    cy.get('[data-testid="chart-download-popover"]').should('not.exist');
  });
});
