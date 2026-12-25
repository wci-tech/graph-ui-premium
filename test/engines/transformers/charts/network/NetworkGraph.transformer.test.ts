import { describe, expect, it } from 'vitest';

import { transformNetworkGraphData as transform } from '@/engines/transformers/charts/network/NetworkGraph.transformer';

describe('Network transformer', () => {
  it('normalizes nodes and edges with optional styling', () => {
    expect(
      transform(
        {
          nodes: [
            { id: 1, label: 'A', size: '5', color: 'red' },
            { id: 'B', size: 0, color: '' },
            { id: 'C' },
          ],
          edges: [
            { from: 1, to: 'B', color: 'blue' },
            { from: 'B', to: 'C' },
          ],
        },
        {},
      ),
    ).toEqual({
      labels: [],
      series: [],
      nodes: [
        { id: '1', label: 'A', size: 5, color: 'red' },
        { id: 'B', label: 'B' },
        { id: 'C', label: 'C' },
      ],
      edges: [
        { from: '1', to: 'B', color: 'blue' },
        { from: 'B', to: 'C' },
      ],
    });
  });
  it('supports custom mappings and JSON', () => {
    expect(
      transform(
        JSON.stringify({
          nodes: [{ key: 'A', title: 'Alpha', weight: 2, shade: 'red' }],
          edges: [{ source: 'A', target: 'A', shade: '' }],
        }),
        {
          nodeIdKey: 'key',
          nodeLabelKey: 'title',
          nodeSizeKey: 'weight',
          nodeColorKey: 'shade',
          edgeFromKey: 'source',
          edgeToKey: 'target',
          edgeColorKey: 'shade',
        },
      ),
    ).toEqual({
      labels: [],
      series: [],
      nodes: [{ id: 'A', label: 'Alpha', size: 2, color: 'red' }],
      edges: [{ from: 'A', to: 'A' }],
    });
    expect(transform({ nodes: [], edges: [] }, undefined as never)).toEqual({
      labels: [],
      series: [],
      nodes: [],
      edges: [],
    });
  });
  it('rejects invalid inputs and identifiers', () => {
    expect(() => transform('{', {})).toThrow('Invalid JSON input.');
    expect(() => transform([], {})).toThrow('Expected a network graph object.');
    expect(() => transform({ nodes: [{ id: '' }], edges: [] }, {})).toThrow(
      'Expected a valid node identifier.',
    );
  });
});
