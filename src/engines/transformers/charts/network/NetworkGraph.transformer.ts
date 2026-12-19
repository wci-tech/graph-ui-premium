import { isEmptyString, isString } from '@wci-tech/core-ui-premium';

import type { ChartData } from '@/engines/engine.types';
import {
    assertValidRow,
    type DataTransformer,
    getOwnValue,
    isRecord,
    parseData,
    resolveLabel,
    resolveNumber,
} from '@/engines/transformers/shared';

import type { NetworkGraphTransformerConfig } from './NetworkGraph.types';

export type { NetworkGraphTransformerConfig } from './NetworkGraph.types';

const resolveInput = (input: unknown): Record<string, unknown> => {
    let data = input;

    if (isString(data)) {
        try {
            data = JSON.parse(data);
        } catch {
            throw new TypeError('[NetworkGraph] Invalid JSON input.');
        }
    }

    if (!isRecord(data)) {
        throw new TypeError('[NetworkGraph] Expected a network graph object.');
    }

    return data;
};

const resolveId = (value: unknown): string => {
    const id = resolveLabel(value);

    if (isEmptyString(id)) {
        throw new TypeError('[NetworkGraph] Expected a valid node identifier.');
    }

    return id;
};

const resolveColor = (value: unknown): string | undefined =>
    isString(value) && !isEmptyString(value) ? value : undefined;

export const transformNetworkGraphData: DataTransformer<
    NetworkGraphTransformerConfig,
    ChartData
> = (
    input,
    {
        nodeIdKey = 'id',
        nodeLabelKey = 'label',
        nodeSizeKey = 'size',
        nodeColorKey = 'color',
        edgeFromKey = 'from',
        edgeToKey = 'to',
        edgeColorKey = 'color',
    } = {},
) => {
        const data = resolveInput(input);

        const nodes = parseData(getOwnValue(data, 'nodes')).map((row, index) => {
            assertValidRow(row, index);

            const id = resolveId(getOwnValue(row, nodeIdKey));
            const label = resolveLabel(getOwnValue(row, nodeLabelKey));
            const size = resolveNumber(getOwnValue(row, nodeSizeKey), Number.NaN);
            const color = resolveColor(getOwnValue(row, nodeColorKey));

            return {
                id,
                label: label || id,
                ...(Number.isFinite(size) && size > 0 ? { size } : {}),
                ...(color !== undefined ? { color } : {}),
            };
        });

        const edges = parseData(getOwnValue(data, 'edges')).map((row, index) => {
            assertValidRow(row, index);

            const from = resolveId(getOwnValue(row, edgeFromKey));
            const to = resolveId(getOwnValue(row, edgeToKey));
            const color = resolveColor(getOwnValue(row, edgeColorKey));

            return {
                from,
                to,
                ...(color !== undefined ? { color } : {}),
            };
        });

        return {
            labels: [],
            series: [],
            nodes,
            edges,
        };
    };