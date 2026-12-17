import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { ColumnFactories, columnDef, DrizzleExtension, FactoryColumns } from '../../base/column.js';

// PostgreSQL has no unsigned bigint and SQLite integers have 64 bits with sign, so both need a wider type
const columns = {
  postgresql: (pg) => pg.numeric({ precision: 20, scale: 0, mode: 'bigint' }),
  mysql: (mysql) => mysql.bigint({ mode: 'bigint', unsigned: true }),
  sqlite: (sqlite) => sqlite.blob({ mode: 'bigint' }),
} satisfies ColumnFactories;
export type UInt64Columns = FactoryColumns<typeof columns>;

declare module '@supschema/common-types/numeric/integer/UInt64.js' {
  interface UInt64 extends DrizzleExtension<UInt64Columns> {}
}

extend(S.UInt64, {
  get $drizzleBaseColumn() {
    return columnDef(columns);
  },
});
