import { CandlestickChart } from '@/components/echarts/components';

const labels = ['2026-01-05', '2026-01-06', '2026-01-07'];
const points = [
  { t: labels[0]!, o: 100, h: 120, l: 95, c: 115, v: 1000 },
  { t: labels[1]!, o: 115, h: 125, l: 100, c: 105, v: 1500 },
  { t: labels[2]!, o: 105, h: 110, l: 98, c: 105, v: 800 },
];
const mockData = { data: { labels, series: points } };
const getChart = () => cy.get('[data-testid="echarts-candlestick-chart-test-id"]');
const getRenderedChart = () => getChart().find('canvas, svg').first();

describe('ECharts CandlestickChart — Accessibility', () => {
  it('renders visible root and chart', () => {
    cy.customMount(<CandlestickChart {...mockData} />);
    getChart().should('be.visible');
    getRenderedChart().should('exist');
  });

  it('applies custom testId', () => {
    cy.customMount(<CandlestickChart {...mockData} testId="custom-candlestick" />);
    cy.get('[data-testid="custom-candlestick"]').find('canvas, svg').should('exist');
  });

  it('exposes default effect', () => {
    cy.customMount(<CandlestickChart {...mockData} />);
    getChart().should('have.attr', 'data-effect', 'none');
  });

  it('exposes explicit effect', () => {
    cy.customMount(<CandlestickChart {...mockData} effect="bounce" />);
    getChart().should('have.attr', 'data-effect', 'bounce');
  });

  it('renders download by default', () => {
    cy.customMount(<CandlestickChart {...mockData} />);
    cy.contains('Download').should('be.visible');
  });

  it('hides download when disabled', () => {
    cy.customMount(<CandlestickChart {...mockData} showDownload={false} />);
    getRenderedChart().should('exist');
    cy.contains('Download').should('not.exist');
  });
});
