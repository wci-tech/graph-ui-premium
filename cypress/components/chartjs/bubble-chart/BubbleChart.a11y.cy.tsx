import { BubbleChart } from '@/components/chartjs/components';

const series = [
  {
    label: 'Revenue',
    data: [
      { x: 10, y: 20, r: 8 },
      { x: 20, y: 35, r: 12 },
    ],
  },
  {
    label: 'Forecast',
    data: [
      { x: 15, y: 25, r: 10 },
      { x: 30, y: 40, r: 16 },
    ],
  },
];
const mockData = { data: series };
const getBubbleChart = () => cy.get('[data-testid="bubble-chart-test-id"]');
const getRenderedChart = () => getBubbleChart().find('canvas').first();

describe('chartjs BubbleChart — Accessibility', () => {
  it('renders visible root and chart', () => {
    cy.customMount(<BubbleChart {...mockData} />);
    getBubbleChart().should('be.visible');
    getRenderedChart().should('exist');
  });
  it('applies custom testId', () => {
    cy.customMount(<BubbleChart {...mockData} testId="custom-bubble" />);
    cy.get('[data-testid="custom-bubble"]').find('canvas').should('exist');
  });
  it('exposes default effect and crosshair', () => {
    cy.customMount(<BubbleChart {...mockData} />);
    getBubbleChart().should('have.attr', 'data-effect', 'none');
    getBubbleChart().should('have.attr', 'data-crosshair', 'false');
  });
  it('exposes explicit effect and crosshair', () => {
    cy.customMount(<BubbleChart {...mockData} effect="bounce" options={{ crosshair: true }} />);
    getBubbleChart().should('have.attr', 'data-effect', 'bounce');
    getBubbleChart().should('have.attr', 'data-crosshair', 'true');
  });
  it('renders download by default', () => {
    cy.customMount(<BubbleChart {...mockData} />);
    cy.contains('Download').should('be.visible');
  });
  it('hides download when disabled', () => {
    cy.customMount(<BubbleChart {...mockData} showDownload={false} />);
    getRenderedChart().should('exist');
    cy.contains('Download').should('not.exist');
  });
});
