/** @jsxImportSource @emotion/react */
import { useState } from 'react';
import StackedBarChart from '@/components/echarts/components/stacked-bar-chart/StackedBarChart';

const labels = ['Jan', 'Feb', 'Mar'];
const series = [
  { label: 'Sales', data: [12, 24, 18] },
  { label: 'Revenue', data: [8, 16, 22] },
];
const mockData = { data: { labels, series } };
const getChart = () => cy.get('[data-testid="echarts-stacked-bar-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('StackedBarChart — Interaction', () => {
  it('handles repeated clicks', () => {
    cy.customMount(<StackedBarChart {...mockData} />);
    getCanvas().click('center', { force: true });
    getCanvas().click('center', { force: true });
    getCanvas().should('exist');
  });

  it('handles crosshair pointer movement', () => {
    cy.customMount(<StackedBarChart {...mockData} options={{ crosshair: true }} />);
    getChart().should('have.attr', 'data-crosshair', 'true');
    getCanvas().trigger('mousemove', { clientX: 100, clientY: 100, force: true });
    getCanvas().trigger('mouseout', { force: true });
    getCanvas().should('exist');
  });

  it('handles disabled crosshair', () => {
    cy.customMount(<StackedBarChart {...mockData} options={{ crosshair: false }} />);
    getChart().should('have.attr', 'data-crosshair', 'false');
    getCanvas().trigger('mousemove', { force: true });
  });

  it('unmounts and remounts', () => {
    const Harness = () => {
      const [visible, setVisible] = useState(true);
      return (
        <>
          <button onClick={() => setVisible((value) => !value)}>Toggle chart</button>
          {visible && <StackedBarChart {...mockData} />}
        </>
      );
    };
    cy.customMount(<Harness />);
    getCanvas().should('exist');
    cy.contains('button', 'Toggle chart').click();
    getChart().should('not.exist');
    cy.contains('button', 'Toggle chart').click();
    getCanvas().should('exist');
  });
});
