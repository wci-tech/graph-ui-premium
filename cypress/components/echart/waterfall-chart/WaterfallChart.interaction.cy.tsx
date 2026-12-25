/** @jsxImportSource @emotion/react */
import { useState } from 'react';
import WaterfallChart from '@/components/echarts/components/waterfall-chart/WaterfallChart';

const labels = ['Opening', 'Sales', 'Costs', 'Total'];
const values = [100, 40, -25, 115];
const mockData = { data: { labels, data: values } };
const getChart = () => cy.get('[data-testid="echarts-waterfall-chart-test-id"]');
const getCanvas = () => getChart().find('canvas').first();

describe('WaterfallChart — interaction', () => {
  it('handles pointer movement with crosshair enabled', () => {
    cy.customMount(<WaterfallChart {...mockData} options={{ crosshair: true }} />);
    getCanvas()
      .trigger('mousemove', { clientX: 120, clientY: 100, force: true })
      .trigger('mouseout', { force: true });
    getCanvas().should('be.visible');
  });

  it('handles clicks', () => {
    cy.customMount(<WaterfallChart {...mockData} />);
    getCanvas().click('center', { force: true }).click('center', { force: true });
    getCanvas().should('be.visible');
  });

  it('updates effect and crosshair', () => {
    const Harness = () => {
      const [active, setActive] = useState(false);
      return (
        <>
          <button onClick={() => setActive(!active)}>Toggle effect</button>
          <WaterfallChart
            {...mockData}
            effect={active ? 'bounce' : 'none'}
            options={{ crosshair: active }}
          />
        </>
      );
    };
    cy.customMount(<Harness />);
    cy.contains('button', 'Toggle effect').click();
    getChart()
      .should('have.attr', 'data-effect', 'bounce')
      .and('have.attr', 'data-crosshair', 'true');
    cy.contains('button', 'Toggle effect').click();
    getChart().should('have.attr', 'data-effect', 'none');
  });

  it('unmounts and remounts', () => {
    const Harness = () => {
      const [visible, setVisible] = useState(true);
      return (
        <>
          <button onClick={() => setVisible(!visible)}>Toggle chart</button>
          {visible && <WaterfallChart {...mockData} />}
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
