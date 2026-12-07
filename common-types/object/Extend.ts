import { defineConstructor, createType, SchemaOptions } from '@supschema/core';
import { Evaluate } from '@supschema/core/utils.js';
import { Object, ObjectProperties } from './Object.js';

export interface Extend<P extends ObjectProperties> extends Object<P> {
  object: Object<any>;
  mixin: ObjectProperties;
}

export const Extend = createType(
  import.meta,
  Object,
  defineConstructor(
    <P1 extends ObjectProperties, P2 extends ObjectProperties>(
      object: Object<P1>,
      mixin: P2,
      opts?: Omit<SchemaOptions<Extend<P1 & P2>>, 'object' | 'mixin' | 'properties'>,
    ): SchemaOptions<Extend<Evaluate<{ [K in keyof P1]: K extends keyof P2 ? unknown : P1[K] } & P2>>> =>
      ({
        properties: {
          ...object.properties,
          ...mixin,
        },
        object,
        mixin,
        ...opts,
      }) as never,
  ),
  ({ properties: _, object, mixin, ...opts }) => [object, mixin, opts] as const,
);
export default Extend;
