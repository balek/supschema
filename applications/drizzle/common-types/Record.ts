import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { DrizzleExtension, InferJsonColumns, jsonColumnDef } from '../base/column.js';

declare module '@supschema/common-types/Record.js' {
  interface Record<K, V> extends DrizzleExtension<InferJsonColumns<Record<K, V>>> {}
}

extend(S.Record, {
  get $drizzleBaseColumn() {
    return jsonColumnDef();
  },
});
