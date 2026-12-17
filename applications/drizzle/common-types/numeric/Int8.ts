import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { ColumnFactories, columnDef, DrizzleColumnDef, FactoryColumns } from '../../base/column.js';

const columns = {
  postgresql: (pg) => pg.smallint(),
  mysql: (mysql) => mysql.tinyint(),
  sqlite: (sqlite) => sqlite.integer(),
} satisfies ColumnFactories;
export type Int8Columns = FactoryColumns<typeof columns>;

declare module '@supschema/common-types/numeric/integer/Int8.js' {
  interface Int8 {
    $drizzleBaseColumn: DrizzleColumnDef<Int8Columns, false>;
  }
}

extend(S.Int8, {
  get $drizzleBaseColumn() {
    return columnDef(columns);
  },
});
