import { AreaChart } from '@/components/echarts/components';

const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const series = [
  { label: 'Revenue', data: [30, 45, 35, 60, 55, 80] },
  { label: 'Forecast', data: [25, 40, 40, 50, 60, 70] },
];
const mockData = { data: { labels, series } };
const getAreaChart = () => cy.get('[data-testid="echarts-area-chart-test-id"]');
const getRenderedChart = () => getAreaChart().find('canvas, svg').first();

describe('ECharts AreaChart — Interaction', () => {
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

  it('keeps chart mounted with dataZoom', () => {
    cy.customMount(
      <AreaChart {...mockData} options={{ dataZoom: [{ type: 'inside' }, { type: 'slider' }] }} />,
    );
    getRenderedChart().click('center', { force: true });
    getRenderedChart().should('exist');
  });
});
