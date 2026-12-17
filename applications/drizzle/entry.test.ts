import { expect, it, vi } from 'vitest';

// Importing a dialect entry point must not load the cores of the other dialects
vi.mock('drizzle-orm/mysql-core', () => {
  throw new Error('drizzle-orm/mysql-core must not be loaded');
});
vi.mock('drizzle-orm/sqlite-core', () => {
  throw new Error('drizzle-orm/sqlite-core must not be loaded');
});

it('loads only the core of the imported dialect', async () => {
  const { drizzleSchema } = await import('./dialects/postgresql.js');
  const { S } = await import('@supschema/common-types');
  const { Model } = await import('@supschema/model-types');

  const Status = S.Enum({ a: {} });
  const Test = Model(
    { name: 'Test', key: ['id'] },
    { id: S.Int32(), status: Status, tags: S.Array(S.String()), data: S.Object({ a: S.Bytes() }) },
  );
  expect(Object.keys(drizzleSchema({ Status, Test }))).toEqual(['Status', 'Test', 'TestRelations']);

  // Other dialects must be loaded by their entry points
  const base = await import('./base/schema.js');
  expect(() => base.drizzleSchema('sqlite', { Test })).toThrow(
    'Dialect sqlite is not loaded. Import `@supschema/drizzle/sqlite`',
  );
});
