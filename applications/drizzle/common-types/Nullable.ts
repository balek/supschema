import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import {
  DrizzleColumnDef,
  DrizzleColumnsOf,
  DrizzleExtended,
  DrizzleExtension,
  getDrizzleColumn,
} from '../base/column.js';

declare module '@supschema/common-types/Nullable.js' {
  interface Nullable<S> extends DrizzleExtension<S extends DrizzleExtended ? DrizzleColumnsOf<S> : undefined, true> {}
}

type ExtendedNullable = S.Nullable<S.DataValue & DrizzleExtended>;
extend(S.Nullable, {
  get $drizzleBaseColumn(): DrizzleColumnDef | undefined {
    // The column of the inner schema, including its `$drizzle` modifiers
    const def = getDrizzleColumn(this.schema);
    if (!def) return;
    return { column: (ctx) => def.column(ctx), nullable: true };
  },
} as ThisType<ExtendedNullable>);
