import { AreaChart } from '@/components/chartjs/components';

const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const series = [
  { label: 'Revenue', data: [30, 45, 35, 60, 55, 80] },
  { label: 'Forecast', data: [25, 40, 40, 50, 60, 70] },
];
const mockData = { labels, data: series };
const getAreaChart = () => cy.get('[data-testid="area-chart-test-id"]');
const getRenderedChart = () => getAreaChart().find('canvas').first();

describe('ChartJS AreaChart — Interaction', () => {
  it('keeps chart mounted after repeated clicks', () => {
    cy.customMount(<AreaChart {...mockData} />);
    getRenderedChart().click('center', { force: true });
    getRenderedChart().click('topLeft', { force: true });
    getRenderedChart().should('exist');
  });

  it('keeps chart mounted during crosshair movement', () => {
    cy.customMount(<AreaChart {...mockData} options={{ crosshair: true }} />);
    getRenderedChart().trigger('mousemove', { clientX: 100, clientY: 100, force: true });
    getRenderedChart().trigger('mouseout', { force: true });
    getRenderedChart().should('exist');
  });

  it('keeps animated chart mounted after clicking', () => {
    cy.customMount(<AreaChart {...mockData} appearance="basic" effect="staggered-reveal" />);
    getRenderedChart().click('center', { force: true });
    getRenderedChart().should('exist');
  });

  it('opens download menu', () => {
    cy.customMount(<AreaChart {...mockData} />);
    cy.contains('Download').parents('[tabindex="0"]').first().click({ force: true });
    cy.contains('PNG Image').should('be.visible');
    cy.contains('JPG Image').should('be.visible');
    cy.contains('SVG Image').should('be.visible');
    getRenderedChart().should('exist');
  });

  it('calls ChartJS onClick', () => {
    const onClick = cy.stub().as('onChartClick');
    cy.customMount(<AreaChart {...mockData} options={{ onClick }} />);
    getRenderedChart().click('center', { force: true });
    cy.get('@onChartClick').should('have.been.called');
  });
});
