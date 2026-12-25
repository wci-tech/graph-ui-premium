/** @jsxImportSource @emotion/react */
import { useState } from 'react';
import StackedAreaChart from '@/components/echarts/components/stacked-area-chart/StackedAreaChart';

const labels = ['Jan', 'Feb', 'Mar'];
const series = [
  { label: 'Sales', data: [12, 24, 18] },
  { label: 'Revenue', data: [8, 16, 22] },
];
const mockData = { data: { labels, series } };
const getChart = () => cy.get('[data-testid="echarts-stacked-area-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('StackedAreaChart — Interaction', () => {
  it('handles repeated clicks', () => {
    cy.customMount(<StackedAreaChart {...mockData} />);
    getCanvas().click('center', { force: true });
    getCanvas().click('center', { force: true });
    getCanvas().should('exist');
  });

  it('handles crosshair pointer movement', () => {
    cy.customMount(<StackedAreaChart {...mockData} options={{ crosshair: true }} />);
    getChart().should('have.attr', 'data-crosshair', 'true');
    getCanvas().trigger('mousemove', { clientX: 100, clientY: 100, force: true });
    getCanvas().trigger('mouseout', { force: true });
    getCanvas().should('exist');
  });

  it('handles disabled crosshair', () => {
    cy.customMount(<StackedAreaChart {...mockData} options={{ crosshair: false }} />);
    getChart().should('have.attr', 'data-crosshair', 'false');
    getCanvas().trigger('mousemove', { force: true });
  });

  it('updates appearance and effect', () => {
    const Harness = () => {
      const [changed, setChanged] = useState(false);
      return (
        <>
          <button onClick={() => setChanged(true)}>Update chart</button>
          <StackedAreaChart
            {...mockData}
            appearance={changed ? 'basic' : 'smooth'}
            effect={changed ? 'bounce' : 'none'}
          />
        </>
      );
    };
    cy.customMount(<Harness />);
    getCanvas().should('exist');
    cy.contains('button', 'Update chart').click();
    getChart()
      .should('have.attr', 'data-appearance', 'basic')
      .and('have.attr', 'data-effect', 'bounce');
    getCanvas().should('exist');
  });

  it('unmounts and remounts', () => {
    const Harness = () => {
      const [visible, setVisible] = useState(true);
      return (
        <>
          <button onClick={() => setVisible((value) => !value)}>Toggle chart</button>
          {visible && <StackedAreaChart {...mockData} />}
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
