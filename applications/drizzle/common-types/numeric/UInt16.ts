import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { ColumnFactories, columnDef, DrizzleColumnDef, FactoryColumns } from '../../base/column.js';

const columns = {
  postgresql: (pg) => pg.integer(),
  mysql: (mysql) => mysql.smallint({ unsigned: true }),
  sqlite: (sqlite) => sqlite.integer(),
} satisfies ColumnFactories;
export type UInt16Columns = FactoryColumns<typeof columns>;

declare module '@supschema/common-types/numeric/integer/UInt16.js' {
  interface UInt16 {
    $drizzleBaseColumn: DrizzleColumnDef<UInt16Columns, false>;
  }
}

extend(S.UInt16, {
  get $drizzleBaseColumn() {
    return columnDef(columns);
  },
});
