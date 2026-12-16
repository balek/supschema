import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { ColumnFactories, columnDef, DrizzleExtension, FactoryColumns } from '../../base/column.js';

const columns = {
  postgresql: (pg) => pg.bigint({ mode: 'bigint' }),
  mysql: (mysql) => mysql.bigint({ mode: 'bigint' }),
  sqlite: (sqlite) => sqlite.blob({ mode: 'bigint' }),
} satisfies ColumnFactories;
export type Int64Columns = FactoryColumns<typeof columns>;

declare module '@supschema/common-types/numeric/integer/Int64.js' {
  interface Int64 extends DrizzleExtension<Int64Columns> {}
}

extend(S.Int64, {
  get $drizzleBaseColumn() {
    return columnDef(columns);
  },
});
