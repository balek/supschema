import { extend, SchemaOptions } from '@supschema/core';
import { S } from '@supschema/common-types';
import { Evaluate } from '@supschema/core/utils.js';
import { ObjectProperties } from '@supschema/common-types/object/Object.js';

declare module '@supschema/common-types/object/Object.js' {
  interface Object<P extends ObjectProperties> {
    $pick<K extends (keyof P & string)[]>(
      keys: readonly [...K],
      opts?: Omit<SchemaOptions<S.Pick<globalThis.Pick<P, K[number]>>>, 'object' | 'keys' | 'properties'>,
    ): S.Pick<Evaluate<globalThis.Pick<P, K[number]>>>;
    $omit<K extends (keyof P & string)[]>(
      keys: readonly [...K],
      opts?: Omit<SchemaOptions<S.Omit<globalThis.Omit<P, K[number]>>>, 'object' | 'keys' | 'properties'>,
    ): S.Omit<Evaluate<globalThis.Omit<P, K[number]>>>;
    $extend<P2 extends ObjectProperties>(
      mixin: P2,
      opts?: Omit<
        SchemaOptions<S.Extend<Evaluate<{ [K in keyof P]: K extends keyof P2 ? unknown : P[K] } & P2>>>,
        'object' | 'mixin' | 'properties'
      >,
    ): S.Extend<Evaluate<{ [K in keyof P]: K extends keyof P2 ? unknown : P[K] } & P2>>;
    $partial(
      opts?: Omit<SchemaOptions<S.Partial<P>>, 'object' | 'properties'>,
    ): S.Partial<P>;
  }
}

extend(S.Object, {
  $pick(keys, opts) {
    return S.Pick(this, keys, opts);
  },
  $omit(keys, opts) {
    return S.Omit(this, keys, opts);
  },
  $extend(mixin, opts) {
    return S.Extend(this, mixin, opts);
  },
  $partial(opts) {
    return S.Partial(this, opts);
  },
});
