import { useState } from 'react';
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

const RemountExample = () => {
  const [mounted, setMounted] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setMounted(false)}>
        Unmount chart
      </button>
      <button type="button" onClick={() => setMounted(true)}>
        Mount chart
      </button>
      {mounted && <CandlestickChart {...mockData} />}
    </>
  );
};

describe('ECharts CandlestickChart — Interaction', () => {
  it('handles repeated chart clicks', () => {
    cy.customMount(<CandlestickChart {...mockData} />);
    getRenderedChart().click('center', { force: true });
    getRenderedChart().click('center', { force: true });
    getChart().should('be.visible');
  });

  it('handles crosshair pointer movement', () => {
    cy.customMount(<CandlestickChart {...mockData} options={{ crosshair: true }} />);
    getRenderedChart().trigger('mousemove', { clientX: 150, clientY: 150, force: true });
    getRenderedChart().trigger('mouseout', { force: true });
    getRenderedChart().should('exist');
  });

  it('handles interactions during animation', () => {
    cy.customMount(<CandlestickChart {...mockData} effect="bounce" />);
    getRenderedChart().click('center', { force: true });
    getRenderedChart().should('exist');
  });

  it('unmounts and remounts the chart', () => {
    cy.customMount(<RemountExample />);
    getRenderedChart().should('exist');
    cy.contains('button', 'Unmount chart').click();
    getChart().should('not.exist');
    cy.contains('button', 'Mount chart').click();
    getRenderedChart().should('exist');
  });
});
