import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import type * as pg from 'drizzle-orm/pg-core';
import type * as mysql from 'drizzle-orm/mysql-core';
import type * as sqlite from 'drizzle-orm/sqlite-core';
import type {} from '@supschema/model-types/Enum.js';
import { dialectColumn, DrizzleColumnDef, DrizzleExtension } from '../base/column.js';

export interface EnumColumns<V extends string> {
  postgresql: pg.PgEnumColumnBuilderInitial<'', [V, ...V[]]>;
  mysql: mysql.MySqlEnumColumnBuilderInitial<'', [V, ...V[]]>;
  sqlite: sqlite.SQLiteTextBuilderInitial<'', [V, ...V[]], undefined>;
}

declare module '@supschema/common-types/Enum.js' {
  interface Enum<V> extends DrizzleExtension<EnumColumns<V>> {}
}

extend(S.Enum, {
  get $drizzleBaseColumn(): DrizzleColumnDef<EnumColumns<string>, false> {
    const values = Object.keys(this.values) as [string, ...string[]];
    return {
      column: (ctx) =>
        dialectColumn(ctx, {
          postgresql: () => ctx.pgEnum(this)(),
          mysql: (mysql) => mysql.mysqlEnum(values),
          sqlite: (sqlite) => sqlite.text({ enum: values }),
        }) as never,
      nullable: false,
    };
  },
});
