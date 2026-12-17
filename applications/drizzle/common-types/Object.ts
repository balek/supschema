import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { DrizzleExtension, InferJsonColumns, jsonColumnDef } from '../base/column.js';

declare module '@supschema/common-types/object/Object.js' {
  interface Object<P> extends DrizzleExtension<InferJsonColumns<Object<P>>> {}
}

extend(S.Object, {
  get $drizzleBaseColumn() {
    return jsonColumnDef();
  },
});
