import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { ColumnFactories, columnDef, DrizzleColumnDef, FactoryColumns } from '../../base/column.js';

const columns = {
  postgresql: (pg) => pg.smallint(),
  mysql: (mysql) => mysql.tinyint({ unsigned: true }),
  sqlite: (sqlite) => sqlite.integer(),
} satisfies ColumnFactories;
export type UInt8Columns = FactoryColumns<typeof columns>;

declare module '@supschema/common-types/numeric/integer/UInt8.js' {
  interface UInt8 {
    $drizzleBaseColumn: DrizzleColumnDef<UInt8Columns, false>;
  }
}

extend(S.UInt8, {
  get $drizzleBaseColumn() {
    return columnDef(columns);
  },
});
