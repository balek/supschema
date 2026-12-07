import { expect, it } from 'vitest';
import { S } from '@supschema/common-types';
import './index.js';

it('supports $omit, $extend and $partial', () => {
  const object = S.Object({ id: S.String(), name: S.String(), age: S.Int32() });

  const omitted = object.$omit(['age'], { title: 'without-age' });
  expect(omitted).toEqual(S.Omit(object, ['age'], { title: 'without-age' }));

  const mixin = { age: S.String(), role: S.String() };
  const extended = object.$extend(mixin, { title: 'extended' });
  expect(extended).toEqual(S.Extend(object, mixin, { title: 'extended' }));

  const partial = object.$partial({ title: 'partial' });
  expect(partial).toEqual(S.Partial(object, { title: 'partial' }));
});
