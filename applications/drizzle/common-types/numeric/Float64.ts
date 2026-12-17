import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { ColumnFactories, columnDef, DrizzleExtension, FactoryColumns } from '../../base/column.js';

const columns = {
  postgresql: (pg) => pg.doublePrecision(),
  mysql: (mysql) => mysql.double(),
  sqlite: (sqlite) => sqlite.real(),
} satisfies ColumnFactories;
export type Float64Columns = FactoryColumns<typeof columns>;

declare module '@supschema/common-types/numeric/float/Float64.js' {
  interface Float64 extends DrizzleExtension<Float64Columns> {}
}

extend(S.Float64, {
  get $drizzleBaseColumn() {
    return columnDef(columns);
  },
});
