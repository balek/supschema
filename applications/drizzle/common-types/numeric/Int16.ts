import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { ColumnFactories, columnDef, DrizzleColumnDef, FactoryColumns } from '../../base/column.js';

const columns = {
  postgresql: (pg) => pg.smallint(),
  mysql: (mysql) => mysql.smallint(),
  sqlite: (sqlite) => sqlite.integer(),
} satisfies ColumnFactories;
export type Int16Columns = FactoryColumns<typeof columns>;

declare module '@supschema/common-types/numeric/integer/Int16.js' {
  interface Int16 {
    $drizzleBaseColumn: DrizzleColumnDef<Int16Columns, false>;
  }
}

extend(S.Int16, {
  get $drizzleBaseColumn() {
    return columnDef(columns);
  },
});
