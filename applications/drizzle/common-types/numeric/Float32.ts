import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { ColumnFactories, columnDef, DrizzleExtension, FactoryColumns } from '../../base/column.js';

const columns = {
  postgresql: (pg) => pg.real(),
  mysql: (mysql) => mysql.float(),
  sqlite: (sqlite) => sqlite.real(),
} satisfies ColumnFactories;
export type Float32Columns = FactoryColumns<typeof columns>;

declare module '@supschema/common-types/numeric/float/Float32.js' {
  interface Float32 extends DrizzleExtension<Float32Columns> {}
}

extend(S.Float32, {
  get $drizzleBaseColumn() {
    return columnDef(columns);
  },
});
