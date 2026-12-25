/** @jsxImportSource @emotion/react */
import { useState } from 'react';
import { SunburstChart } from '@/components/echarts/components/sunburst-chart';

const series = [
  {
    name: 'Revenue',
    data: [
      {
        name: 'Products',
        children: [
          { name: 'Hardware', value: 40 },
          { name: 'Software', value: 30 },
        ],
      },
      { name: 'Services', value: 30 },
    ],
  },
];
const mockData = { data: { series } };
const getChart = () => cy.get('[data-testid="echarts-sunburst-chart-test-id"]');
const getRenderedChart = () => getChart().find('canvas, svg').first();

describe('ECharts SunburstChart — interaction', () => {
  it('handles pointer movement and clicks', () => {
    cy.customMount(<SunburstChart {...mockData} options={{ animation: false }} />);
    getRenderedChart().trigger('mousemove', { clientX: 100, clientY: 100, force: true });
    getRenderedChart().click('center', { force: true });
    getRenderedChart().trigger('mouseout', { force: true });
    getChart().should('be.visible');
  });
  it('handles repeated clicks with node navigation disabled', () => {
    cy.customMount(
      <SunburstChart {...mockData} options={{ nodeClick: false, animation: false }} />,
    );
    getRenderedChart().click('center', { force: true });
    getRenderedChart().click('center', { force: true });
    getChart().should('exist');
  });
  it('updates effect and remounts the chart', () => {
    const Harness = () => {
      const [visible, setVisible] = useState(true);
      const [animated, setAnimated] = useState(false);
      return (
        <>
          <button onClick={() => setAnimated((value) => !value)}>Change effect</button>
          <button onClick={() => setVisible((value) => !value)}>Toggle chart</button>
          {visible && <SunburstChart {...mockData} effect={animated ? 'bounce' : 'none'} />}
        </>
      );
    };
    cy.customMount(<Harness />);
    getRenderedChart().should('exist');
    cy.contains('button', 'Change effect').click();
    getChart().should('have.attr', 'data-effect', 'bounce');
    getRenderedChart().should('exist');
    cy.contains('button', 'Toggle chart').click();
    getChart().should('not.exist');
    cy.contains('button', 'Toggle chart').click();
    getRenderedChart().should('exist');
  });
});
