import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { ColumnFactories, columnDef, DrizzleColumnDef, FactoryColumns } from '../../base/column.js';

const columns = {
  postgresql: (pg) => pg.integer(),
  mysql: (mysql) => mysql.int(),
  sqlite: (sqlite) => sqlite.integer(),
} satisfies ColumnFactories;
export type Int32Columns = FactoryColumns<typeof columns>;

declare module '@supschema/common-types/numeric/integer/Int32.js' {
  interface Int32 {
    $drizzleBaseColumn: DrizzleColumnDef<Int32Columns, false>;
  }
}

extend(S.Int32, {
  get $drizzleBaseColumn() {
    return columnDef(columns);
  },
});
