import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { ColumnFactories, columnDef, DrizzleExtension, FactoryColumns } from '../base/column.js';

// `bytea` and `longblob` are not provided by the dialect cores
const columns = {
  postgresql: (pg) => pg.customType<{ data: Buffer }>({ dataType: () => 'bytea' })(),
  mysql: (mysql) => mysql.customType<{ data: Buffer }>({ dataType: () => 'longblob' })(),
  sqlite: (sqlite) => sqlite.blob({ mode: 'buffer' }),
} satisfies ColumnFactories;
export type BytesColumns = FactoryColumns<typeof columns>;

declare module '@supschema/common-types/Bytes.js' {
  interface Bytes extends DrizzleExtension<BytesColumns> {}
}

extend(S.Bytes, {
  get $drizzleBaseColumn() {
    return columnDef(columns);
  },
});
