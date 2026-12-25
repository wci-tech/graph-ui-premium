/** @jsxImportSource @emotion/react */
import WaterfallChart from '@/components/echarts/components/waterfall-chart/WaterfallChart';

const labels = ['Opening', 'Sales', 'Costs', 'Total'];
const values = [100, 40, -25, 115];
const mockData = { data: { labels, data: values } };
const getChart = () => cy.get('[data-testid="echarts-waterfall-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('WaterfallChart — a11y', () => {
  it('renders the chart', () => {
    cy.customMount(<WaterfallChart {...mockData} />);
    getChart().should('be.visible');
    getCanvas().should('be.visible');
  });

  it('supports a custom test ID', () => {
    cy.customMount(<WaterfallChart {...mockData} testId="custom-waterfall" />);
    cy.get('[data-testid="custom-waterfall"]').should('be.visible');
  });

  it('uses default effect and crosshair', () => {
    cy.customMount(<WaterfallChart {...mockData} />);
    getChart()
      .should('have.attr', 'data-effect', 'none')
      .and('have.attr', 'data-crosshair', 'false');
  });

  it('shows download by default', () => {
    cy.customMount(<WaterfallChart {...mockData} />);
    getChart().contains('Download').should('exist');
  });

  it('hides download when disabled', () => {
    cy.customMount(<WaterfallChart {...mockData} showDownload={false} />);
    getCanvas().should('be.visible');
    getChart().contains('Download').should('not.exist');
  });
});
