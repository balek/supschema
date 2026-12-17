import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { is } from 'drizzle-orm';
import type * as pg from 'drizzle-orm/pg-core';
import type { Infer } from '@supschema/ts-infer';
import { DialectColumns } from '../base/dialect.js';
import {
  DrizzleColumnDef,
  DrizzleColumnsOf,
  DrizzleExtended,
  DrizzleExtension,
  DrizzleNullableOf,
  getDrizzleColumn,
  JsonColumns,
  jsonColumn,
} from '../base/column.js';

/** Columns which can't be items of a native PostgreSQL array, the array is stored as JSON instead */
// Matched by the column type tag: the builder classes are structurally too similar
type NonNativeArrayItem = { _: { columnType: 'PgArray' | 'PgJsonb' | 'PgJson' } };
const isNonNativeArrayItem = (column: unknown, core: typeof pg) =>
  is(column, core.PgArrayBuilder) || is(column, core.PgJsonbBuilder) || is(column, core.PgJsonBuilder);

/**
 * Only PostgreSQL has native arrays. Arrays of nullable items are stored as JSON: drizzle-orm 0.x reads NULL items
 * as the string "NULL" or fails, e.g. for bigint. drizzle-orm 1.0 reads them correctly, but still types items as
 * non-nullable, so native arrays would need `$type` there.
 */
export type ArrayColumns<I> = I extends DrizzleExtended
  ? [DrizzleColumnsOf<I>, DrizzleNullableOf<I>, JsonColumns<Infer<I>[]>] extends [
      infer C extends DialectColumns,
      infer N,
      infer J extends JsonColumns<Infer<I>[]>,
    ]
    ? {
        postgresql: N extends true
          ? J['postgresql']
          : C['postgresql'] extends NonNativeArrayItem
            ? J['postgresql']
            : C['postgresql'] extends { array(): infer A extends pg.PgColumnBuilderBase }
              ? A
              : J['postgresql'];
        mysql: J['mysql'];
        sqlite: J['sqlite'];
      }
    : never
  : undefined;

declare module '@supschema/common-types/Array.js' {
  interface Array<S> extends DrizzleExtension<ArrayColumns<S>> {}
}

type ExtendedArray = S.Array<S.DataValue & DrizzleExtended>;
extend(S.Array, {
  get $drizzleBaseColumn(): DrizzleColumnDef | undefined {
    // The column of the item, including its `$drizzle` modifiers
    const item = getDrizzleColumn(this.items);
    if (!item) return;

    return {
      column: (ctx) => {
        if (ctx.dialect !== 'postgresql' || item.nullable) return jsonColumn(ctx) as never;
        const column = item.column(ctx);
        return (
          isNonNativeArrayItem(column, ctx.core as typeof pg) ? jsonColumn(ctx) : (column as pg.PgColumnBuilder).array()
        ) as never;
      },
      nullable: false,
    };
  },
} as ThisType<ExtendedArray>);
