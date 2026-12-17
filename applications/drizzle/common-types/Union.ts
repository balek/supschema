import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { DrizzleExtension, InferJsonColumns, jsonColumnDef } from '../base/column.js';

declare module '@supschema/common-types/Union.js' {
  interface Union<T> extends DrizzleExtension<InferJsonColumns<Union<T>>> {}
}

extend(S.Union, {
  get $drizzleBaseColumn() {
    return jsonColumnDef();
  },
});
