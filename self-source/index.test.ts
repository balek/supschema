import { it, expect } from 'vitest';
import { generateSelfSourceFilesOutput } from './index.js';
import { modifyOpts, Schema, SchemaPathGetter } from '@supschema/core';
import { S } from '@supschema/common-types';
import { Model, ModelRelation } from '@supschema/model-types';

const basePath = new URL('..', import.meta.url).href;
const pathGetter: SchemaPathGetter = (m) =>
  m.url
    .replace(basePath, '@supschema/')
    .replace(/\.ts$/, '')
    .replace(/\/index$/, '');

it('basic schema', () => {
  const path = 'test/test.ts';
  const output = generateSelfSourceFilesOutput({ [path]: { Basic: Schema() } }, pathGetter);
  expect(output).toEqual({
    kind: 'directory',
    path: './',
    contents: [
      {
        filetype: 'typescript',
        kind: 'file',
        path,
        contents: `import Schema from "@supschema/core/Schema";

export const Basic = Schema();
`,
      },
    ],
  });
});

it('nested schema values', async () => {
  const schema = Schema({ foo: 'bar', nested: [Schema({ value: 'x' })] });
  const path = 'test/test.ts';
  const output = generateSelfSourceFilesOutput({ [path]: { Complex: schema } }, pathGetter);
  expect(output).toEqual({
    kind: 'directory',
    path: './',
    contents: [
      {
        filetype: 'typescript',
        kind: 'file',
        path,
        contents: `import Schema from "@supschema/core/Schema";

export const Complex = Schema({
  foo: "bar",
  nested: [
    Schema({
      value: "x",
    })
  ],
});
`,
      },
    ],
  });
});

it('schema references', async () => {
  const Schema1 = Schema();
  const Schema2 = Schema({ nested: Schema1 });
  const Schema3 = Schema({ nested: modifyOpts(Schema2, { test: 1 }) });
  const path1 = 'test1.ts';
  const path2 = 'test2.ts';
  const output = generateSelfSourceFilesOutput({ [path1]: { Schema1, Schema2 }, [path2]: { Schema3 } }, pathGetter);
  expect(output).toEqual({
    kind: 'directory',
    path: './',
    contents: [
      {
        filetype: 'typescript',
        kind: 'file',
        path: path1,
        contents: `import Schema from "@supschema/core/Schema";

export const Schema1 = Schema();
export const Schema2 = Schema({
  nested: Schema1,
});
`,
      },
      {
        filetype: 'typescript',
        kind: 'file',
        path: path2,
        contents: `import Schema from "@supschema/core/Schema";
import { modifyOpts } from "@supschema/core";
import { Schema2 } from "./test1.js";

export const Schema3 = Schema({
  nested: modifyOpts(
    Schema2,
    {
      test: 1,
    }
  ),
});
`,
      },
    ],
  });
});

const contentsOf = (files: Record<string, Record<string, Schema>>) => {
  const output = generateSelfSourceFilesOutput(files, pathGetter);
  return output.contents.map((file) => ('contents' in file ? file.contents : undefined));
};

it('writes a schema with a modified data option', () => {
  const Base = Schema({ a: 0 });
  expect(contentsOf({ 'test.ts': { Base, Modified: modifyOpts(Base, { a: 1 }) } })).toEqual([
    `import Schema from "@supschema/core/Schema";
import { modifyOpts } from "@supschema/core";

export const Base = Schema({
  a: 0,
});
export const Modified = modifyOpts(
  Base,
  {
    a: 1,
  }
);
`,
  ]);
});

it('leaves functions out', () => {
  const Base = Schema({ a: 0 });
  const fn = () => 1;
  const OnlyFunctions = modifyOpts(Base, { fns: [fn] } as never);
  const Mixed = Schema({ fn, fns: [fn], obj: { fn }, list: [1, fn], nested: modifyOpts(Base, { fn, a: 1 } as never) });
  expect(contentsOf({ 'test.ts': { Base, OnlyFunctions, Mixed } })).toEqual([
    `import Schema from "@supschema/core/Schema";
import { modifyOpts } from "@supschema/core";

export const Base = Schema({
  a: 0,
});
export const OnlyFunctions = Base;
export const Mixed = Schema({
  list: [1],
  nested: modifyOpts(
    Base,
    {
      a: 1,
    }
  ),
});
`,
  ]);
});

it('leaves function options and symbol keys out', () => {
  const Base = Schema();
  expect(
    contentsOf({
      'test.ts': {
        Base,
        Mixed: modifyOpts(Base, { a: 1, f: () => 1 } as never),
        OnlyFunctions: modifyOpts(Base, { f: () => 1 } as never),
        OnlySymbols: modifyOpts(Base, { [Symbol('runtime only')]: 1 } as never),
        Nested: Schema({ nested: Schema({ b: 2, f: () => 1 }) }),
      },
    }),
  ).toEqual([
    `import Schema from "@supschema/core/Schema";
import { modifyOpts } from "@supschema/core";

export const Base = Schema();
export const Mixed = modifyOpts(
  Base,
  {
    a: 1,
  }
);
export const OnlyFunctions = Base;
export const OnlySymbols = Base;
export const Nested = Schema({
  nested: Schema({
    b: 2,
  }),
});
`,
  ]);
});

it('writes model relations', () => {
  const Author = Model({ name: 'Author', key: ['id'] }, { id: S.String() });
  const Book = Model({ name: 'Book', key: ['id'] }, { id: S.String(), authorId: S.String() });
  const BookAuthor = ModelRelation(Book, 'author', ['authorId'], Author, 'books', ['id'], { onDelete: 'Cascade' });

  expect(contentsOf({ 'test.ts': { Author, Book, BookAuthor } })[0]).toContain(
    `export const BookAuthor = ModelRelation(
  Book,
  "author",
  ["authorId"],
  Author,
  "books",
  ["id"],
  {
    onDelete: "Cascade",
  }
);`,
  );
  // The reverse relation is computed, not an option
  expect(BookAuthor.rev.name).toBe('books');
  expect(Object.keys(BookAuthor)).not.toContain('rev');
});
