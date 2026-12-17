import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { ColumnFactories, columnDef, DrizzleColumnDef, FactoryColumns } from '../../base/column.js';

const columns = {
  postgresql: (pg) => pg.bigint({ mode: 'number' }),
  mysql: (mysql) => mysql.int({ unsigned: true }),
  sqlite: (sqlite) => sqlite.integer(),
} satisfies ColumnFactories;
export type UInt32Columns = FactoryColumns<typeof columns>;

declare module '@supschema/common-types/numeric/integer/UInt32.js' {
  interface UInt32 {
    $drizzleBaseColumn: DrizzleColumnDef<UInt32Columns, false>;
  }
}

extend(S.UInt32, {
  get $drizzleBaseColumn() {
    return columnDef(columns);
  },
});
