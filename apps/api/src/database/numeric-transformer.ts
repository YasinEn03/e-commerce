import { ValueTransformer } from 'typeorm';

/** Postgres returns numeric columns as text; the API should answer with numbers. */
export const numericTransformer: ValueTransformer = {
  to: (value: number | undefined) => value,
  from: (value: string | null) => (value === null ? null : Number(value)),
};
