import { extend, modifyOpts } from '@supschema/core';
import { S } from '@supschema/common-types';
import { DrizzleColumnModifier } from '../base/column.js';

extend(S.DataValue, {
  $drizzle(this: S.DataValue, modify: DrizzleColumnModifier) {
    return modifyOpts(this, { drizzleColumn: [...(this.drizzleColumn ?? []), modify] });
  },
} as never);
