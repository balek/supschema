import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { DrizzleExtension, InferJsonColumns, jsonColumnDef } from '../base/column.js';

declare module '@supschema/common-types/Intersect.js' {
  interface Intersect<T> extends DrizzleExtension<InferJsonColumns<Intersect<T>>> {}
}

extend(S.Intersect, {
  get $drizzleBaseColumn() {
    return jsonColumnDef();
  },
});
