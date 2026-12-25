/** @jsxImportSource @emotion/react */
import { PieChart } from '@/components/echarts/components';
import { useState } from 'react';

const labels = ['Revenue', 'Costs', 'Profit'];
const mockData = { data: { labels, data: [45, 30, 25] } };
const getChart = () => cy.get('[data-testid="echarts-pie-chart-test-id"]');
const getRenderedChart = () => getChart().find('canvas, svg').first();

describe('ECharts PieChart — interaction', () => {
  it('handles pointer interactions', () => {
    cy.customMount(<PieChart {...mockData} />);
    getRenderedChart().trigger('mousemove', { clientX: 100, clientY: 100, force: true });
    getRenderedChart().click('center', { force: true });
    getRenderedChart().trigger('mouseout', { force: true });
    getChart().should('be.visible');
  });
  it('handles interaction during animation', () => {
    cy.customMount(<PieChart {...mockData} effect="bounce" />);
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
          {visible && <PieChart {...mockData} />}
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
