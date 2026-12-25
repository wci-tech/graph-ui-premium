import type { ComponentProps } from 'react';
import { useState } from 'react';

import { BubbleChart } from '@/components/echarts/components';

const series: NonNullable<ComponentProps<typeof BubbleChart>['data']>['series'] = [
  {
    label: 'Revenue',
    data: [
      [10, 20, 8],
      [20, 35, 12],
    ],
  },
  {
    label: 'Forecast',
    data: [
      [15, 25, 10],
      [30, 40, 16],
    ],
  },
];

const mockData = { data: { series } };

const getBubbleChart = () => cy.get('[data-testid="echarts-bubble-chart-test-id"]');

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

describe('ECharts BubbleChart — Interaction', () => {
  it('handles canvas clicks', () => {
    cy.customMount(<BubbleChart {...mockData} />);

    getRenderedChart().click('center', { force: true });
    getRenderedChart().click('center', { force: true });
    getRenderedChart().should('exist');
  });

  it('handles crosshair pointer movement', () => {
    cy.customMount(<BubbleChart {...mockData} options={{ crosshair: true }} />);

    getRenderedChart().trigger('mousemove', {
      clientX: 100,
      clientY: 100,
      force: true,
    });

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
