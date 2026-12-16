import { createType, defineConstructor, SchemaOptions } from '@supschema/core';
import DataValue from '../DataValue.js';

/** Type-only brand, so `Optional` isn't structurally equal to `Nullable` */
export declare const OPTIONAL: unique symbol;

export interface Optional<S extends DataValue> extends DataValue {
  readonly [OPTIONAL]: true;
  schema: S;
}

export const Optional = createType(
  import.meta,
  DataValue,
  defineConstructor(
    <S extends DataValue>(schema: S, opts?: Omit<SchemaOptions<Optional<S>>, 'schema'>): SchemaOptions<Optional<S>> =>
      ({
        schema,
        ...opts,
      }) as never,
  ),
  ({ schema, ...opts }) => [schema, opts] as const,
);
export default Optional;
