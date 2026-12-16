import { extend, modifyOpts } from '@supschema/core';
import { S } from '@supschema/common-types';
import { DRIZZLE_COLUMN_MODIFIERS, DrizzleColumnModifier } from '../base/column.js';

extend(S.DataValue, {
  $drizzle(this: S.DataValue, modify: DrizzleColumnModifier) {
    const modifiers = [...(this[DRIZZLE_COLUMN_MODIFIERS] ?? []), modify];
    return modifyOpts(this, { [DRIZZLE_COLUMN_MODIFIERS]: modifiers } as never);
  },
} as never);
