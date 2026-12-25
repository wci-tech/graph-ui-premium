import { useState } from 'react';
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

const RemountExample = () => {
  const [mounted, setMounted] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setMounted(!mounted)}>
        Toggle chart
      </button>
      {mounted && <BubbleChart {...mockData} />}
    </>
  );
};

describe('chartjs BubbleChart — Interaction', () => {
  it('handles canvas clicks', () => {
    cy.customMount(<BubbleChart {...mockData} />);
    getRenderedChart().click('center', { force: true });
    getRenderedChart().click('center', { force: true });
    getRenderedChart().should('exist');
  });
  it('handles crosshair pointer movement', () => {
    cy.customMount(<BubbleChart {...mockData} options={{ crosshair: true }} />);
    getRenderedChart().trigger('mousemove', { clientX: 100, clientY: 100, force: true });
    getRenderedChart().trigger('mouseout', { force: true });
    getBubbleChart().should('have.attr', 'data-crosshair', 'true');
  });
  it('handles interaction with animation enabled', () => {
    cy.customMount(<BubbleChart {...mockData} effect="elastic" />);
    getRenderedChart().click('center', { force: true });
    getRenderedChart().should('exist');
  });
  it('unmounts and remounts the chart', () => {
    cy.customMount(<RemountExample />);
    getRenderedChart().should('exist');
    cy.contains('button', 'Toggle chart').click();
    getBubbleChart().should('not.exist');
    cy.contains('button', 'Toggle chart').click();
    getRenderedChart().should('exist');
  });
});
