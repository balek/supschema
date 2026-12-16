import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { DrizzleExtension, InferJsonColumns, jsonColumnDef } from '../base/column.js';

declare module '@supschema/common-types/Tuple.js' {
  interface Tuple<T> extends DrizzleExtension<InferJsonColumns<Tuple<T>>> {}
}

extend(S.Tuple, {
  get $drizzleBaseColumn() {
    return jsonColumnDef();
  },
});
