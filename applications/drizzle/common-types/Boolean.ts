import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { ColumnFactories, columnDef, DrizzleExtension, FactoryColumns } from '../base/column.js';

const columns = {
  postgresql: (pg) => pg.boolean(),
  mysql: (mysql) => mysql.boolean(),
  sqlite: (sqlite) => sqlite.integer({ mode: 'boolean' }),
} satisfies ColumnFactories;
export type BooleanColumns = FactoryColumns<typeof columns>;

declare module '@supschema/common-types/Boolean.js' {
  interface Boolean extends DrizzleExtension<BooleanColumns> {}
}

extend(S.Boolean, {
  get $drizzleBaseColumn() {
    return columnDef(columns);
  },
});
