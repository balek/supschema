import { expectTypeOf, it } from 'vitest';
import { S } from '@supschema/common-types';
import { Infer } from './index.js';

it('infers optional properties, also when other applications extend Optional', () => {
  const Test = S.Object({
    optional: S.Optional(S.Int32()),
    nullable: S.Nullable(S.String()),
    nested: S.Optional(S.Object({ a: S.Optional(S.Boolean()) })),
  });

  expectTypeOf<Infer<typeof Test>>().toEqualTypeOf<{
    optional?: number | undefined;
    nullable: string | null;
    nested?: { a?: boolean | undefined } | undefined;
  }>();
});

it('infers 64 bit integers and bytes', () => {
  expectTypeOf<Infer<S.Int64>>().toEqualTypeOf<bigint>();
  expectTypeOf<Infer<S.UInt64>>().toEqualTypeOf<bigint>();
  expectTypeOf<Infer<S.Bytes>>().toEqualTypeOf<Uint8Array>();
});
