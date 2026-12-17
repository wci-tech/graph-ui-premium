export type TransformerRow = Record<string, unknown>;

export type DataTransformer<TConfig, TOutput> = (input: unknown, config: TConfig) => TOutput;
