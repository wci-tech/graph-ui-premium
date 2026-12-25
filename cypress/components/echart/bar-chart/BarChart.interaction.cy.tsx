/** @jsxImportSource @emotion/react */
import { useState } from 'react';
import { BarChart } from '@/components/echarts/components';

const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const series = [
  { label: 'Revenue', data: [30, 45, 35, 60, 55, 80] },
  { label: 'Forecast', data: [25, 40, 40, 50, 60, 70] },
];
const mockData = { data: { labels, series } };
const getBarChart = () => cy.get('[data-testid="echarts-bar-chart-test-id"]');
const getRenderedChart = () => getBarChart().find('canvas, svg').first();

const InteractiveBarChart = () => {
  const [horizontal, setHorizontal] = useState(false);
  const [visible, setVisible] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setHorizontal((value) => !value)}>
        Change orientation
      </button>
      <button type="button" onClick={() => setVisible((value) => !value)}>
        Toggle chart
      </button>
      {visible && <BarChart {...mockData} options={{ horizontal }} />}
    </>
  );
};

describe('ECharts BarChart — Interaction', () => {
  it('responds to repeated chart clicks', () => {
    cy.customMount(<BarChart {...mockData} />);
    getRenderedChart().click('center', { force: true });
    getRenderedChart().click('center', { force: true });
    getRenderedChart().should('exist');
  });

  it('handles pointer movement with crosshair enabled', () => {
    cy.customMount(<BarChart {...mockData} options={{ crosshair: true }} />);
    getRenderedChart().trigger('mousemove', { clientX: 120, clientY: 100, force: true });
    getRenderedChart().trigger('mouseout', { force: true });
    getRenderedChart().should('exist');
  });

  it('responds to clicks with animation enabled', () => {
    cy.customMount(<BarChart {...mockData} effect="bounce" />);
    getRenderedChart().click('center', { force: true });
    getRenderedChart().should('exist');
  });

  it('renders after changing orientation and remounting', () => {
    cy.customMount(<InteractiveBarChart />);
    getRenderedChart().should('exist');
    cy.contains('button', 'Change orientation').click();
    getRenderedChart().should('exist');
    cy.contains('button', 'Toggle chart').click();
    getBarChart().should('not.exist');
    cy.contains('button', 'Toggle chart').click();
    getRenderedChart().should('exist');
  });
});
