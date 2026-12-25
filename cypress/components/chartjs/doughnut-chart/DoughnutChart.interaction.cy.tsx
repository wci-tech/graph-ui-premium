/** @jsxImportSource @emotion/react */
import { DoughnutChart } from '@/components/chartjs/components';
import { useState } from 'react';

const labels = ['Revenue', 'Costs', 'Profit'];
const series = [
  { label: 'Current', data: [45, 30, 25] },
  { label: 'Previous', data: [40, 35, 25] },
];
const mockData = { labels, data: [45, 30, 25] };
const getChart = () => cy.get('[data-testid="doughnut-chart-test-id"]');
const getRenderedChart = () => getChart().find('canvas').first();

describe('ChartJS DoughnutChart — interaction', () => {
  it('handles pointer interactions', () => {
    cy.customMount(<DoughnutChart {...mockData} />);
    getRenderedChart().trigger('mousemove', { clientX: 100, clientY: 100, force: true });
    getRenderedChart().click('center', { force: true });
    getRenderedChart().trigger('mouseout', { force: true });
    getChart().should('be.visible');
  });
  it('handles interaction during animation', () => {
    cy.customMount(<DoughnutChart {...mockData} effect="bounce" />);
    getRenderedChart().click('center', { force: true });
    getChart().should('exist');
  });
  it('unmounts and remounts the chart', () => {
    const Example = () => {
      const [visible, setVisible] = useState(true);
      return (
        <>
          <button type="button" onClick={() => setVisible((value) => !value)}>
            Toggle chart
          </button>
          {visible && <DoughnutChart {...mockData} />}
        </>
      );
    };
    cy.customMount(<Example />);
    getRenderedChart().should('exist');
    cy.contains('button', 'Toggle chart').click();
    getChart().should('not.exist');
    cy.contains('button', 'Toggle chart').click();
    getRenderedChart().should('exist');
  });
});
