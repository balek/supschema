import type * as pg from 'drizzle-orm/pg-core';
import { groupBy } from 'remeda';
import { extractOptionsModification, Schema } from '@supschema/core';
import { Model, ModelRelation } from '@supschema/model-types';
import type { S } from '@supschema/common-types';
import Enum from '@supschema/common-types/Enum.js';
import { getDialectCore, registerDialect, type DialectCores, type DrizzleDialect } from './dialect.js';
import type { DrizzleContext } from './column.js';
import {
  assertSupported,
  buildColumns,
  buildTableExtras,
  tableFunctionNames,
  type AnyBuilder,
  type AnyDbSchema,
  type AnyTable,
  type DrizzleTable,
  type ModelLike,
} from './table.js';
import { buildRelations, type DrizzleRelations } from './relations.js';

interface EnumLike<V extends string = string> {
  values: Record<V, unknown>;
}

type ModelKeys<T> = { [K in keyof T]: T[K] extends ModelLike ? K : never }[keyof T] & string;
type EnumKeys<T> = { [K in keyof T]: T[K] extends EnumLike ? K : never }[keyof T] & string;

type EnumTuple<E> = E extends EnumLike<infer V> ? [V, ...V[]] : never;

/**
 * Result of {@link drizzleSchema}. Besides tables, relations and enums it contains database schemas (`<name>Schema`),
 * which are typed as `unknown`.
 */
export type DrizzleSchema<D extends DrizzleDialect, T extends Record<string, Schema>> = {
  [K in ModelKeys<T>]: DrizzleTable<D, Extract<T[K], ModelLike>>;
} & {
  [K in ModelKeys<T> as `${K}Relations`]: DrizzleRelations<T, Extract<T[K], ModelLike>>;
} & (D extends 'postgresql' ? { [K in EnumKeys<T>]: pg.PgEnum<EnumTuple<T[K]>> } : unknown) & {
    [K: string]: unknown;
  };

/** Whether two enum schemas are the same database enum */
const isSameDbEnum = (a: S.Enum, b: S.Enum) =>
  a.values === b.values && a.dbName === b.dbName && a.dbSchema === b.dbSchema;

/** The schema and the schemas it was derived from with `modifyOpts`, as long as they are the same database enum */
const sameDbEnumAncestors = (schema: S.Enum) => {
  const ancestors = [schema];
  for (
    let s = extractOptionsModification(schema)?.originalSchema;
    s instanceof Enum && isSameDbEnum(s, schema);
    s = extractOptionsModification(s)?.originalSchema
  )
    ancestors.push(s);
  return ancestors;
};

/**
 * Creates drizzle tables, relations, enums and database schemas from supschema models.
 * Models, model relations and enums are used, other schemas are ignored.
 *
 * Keys of the result are names of exports expected by drizzle-kit: tables and enums keep keys of the input,
 * relations are exported as `<Model>Relations` and database schemas as `<name>Schema`.
 * For PostgreSQL, every enum used by a column must be passed, as it is a named type.
 */
export const drizzleSchema = <D extends DrizzleDialect, T extends Record<string, Schema>>(
  dialect: D,
  schemas: T,
): DrizzleSchema<D, T> => {
  const core = getDialectCore(dialect) as AnyBuilder;
  const entries = Object.entries(schemas);
  const models = entries.filter((e): e is [string, Model] => e[1] instanceof Model);
  const relations = Object.values(schemas).filter((s) => s instanceof ModelRelation);
  const directRelations = groupBy(relations, (r) => r.model.name);
  const reverseRelations = groupBy(relations, (r) => r.otherModel.name);

  const result: Record<string, unknown> = {};
  /** What each export of the result is, for errors about duplicate export names */
  const exportKinds = new Map<string, string>();
  const addExport = (name: string, kind: string, value: unknown) => {
    const existing = exportKinds.get(name);
    if (existing) throw new Error(`Export name ${name} of ${kind} is already used by ${existing}`);
    exportKinds.set(name, kind);
    result[name] = value;
  };

  const dbSchemas = new Map<string, AnyDbSchema>();
  const getDbSchema = (name: string) => {
    let dbSchema = dbSchemas.get(name);
    if (!dbSchema) {
      if (dialect === 'sqlite') throw new Error('Database schemas are not supported by SQLite');
      dbSchema = dialect === 'postgresql' ? core.pgSchema(name) : core.mysqlSchema(name);
      dbSchemas.set(name, dbSchema);
      addExport(name + 'Schema', `database schema ${name}`, dbSchema);
    }
    return dbSchema;
  };
  /** Database schema of a model or enum, `public` is the default schema of PostgreSQL and can't be declared */
  const dbSchemaOf = (s: { dbSchema?: string }) =>
    dialect === 'postgresql' && s.dbSchema === 'public' ? undefined : s.dbSchema;
  for (const [, s] of entries) {
    const dbSchema = s instanceof Model || (s instanceof Enum && dialect === 'postgresql') ? dbSchemaOf(s) : undefined;
    if (dbSchema) getDbSchema(dbSchema);
  }

  /** PostgreSQL types by qualified name. Every table has a row type of the same name, so tables are included */
  const pgTypeNames = new Map<string, string>();
  const declarePgType = (dbSchema: string | undefined, dbName: string, kind: string) => {
    const name = `${dbSchema ?? 'public'}.${dbName}`;
    const declared = pgTypeNames.get(name);
    if (declared) throw new Error(`${declared} and ${kind} have the same database name ${name}`);
    pgTypeNames.set(name, kind);
  };

  const enums = new Map<Schema, pg.PgEnum<[string, ...string[]]>>();
  /** Finds the declared enum of a schema or of a schema it was derived from with the same values and database name */
  const findEnum = (schema: S.Enum) => sameDbEnumAncestors(schema).map((s) => enums.get(s)).find(Boolean);
  /** Declares the enum exported as `name`, its database name is `dbName` or the export name */
  const declareEnum = (name: string, schema: S.Enum) => {
    const dbName = schema.dbName ?? name;
    const dbSchema = dbSchemaOf(schema);
    declarePgType(dbSchema, dbName, `Enum ${name}`);
    const values = Object.keys(schema.values) as [string, ...string[]];
    const pgEnum = dbSchema
      ? (getDbSchema(dbSchema) as pg.PgSchema).enum(dbName, values)
      : (core as typeof pg).pgEnum(dbName, values);
    enums.set(schema, pgEnum);
    addExport(name, `enum ${name}`, pgEnum);
  };
  if (dialect === 'postgresql') {
    for (const [name, s] of entries) if (s instanceof Enum) declareEnum(name, s);
  }

  const ctx: DrizzleContext<D> = {
    dialect,
    core,
    pgEnum: (schema) => {
      const e = findEnum(schema);
      // A PostgreSQL enum is a named type, so its name must not depend on the property using it
      if (!e)
        throw new Error(
          'Enum is not passed to drizzleSchema. PostgreSQL enums are named types, ' +
            'export the enum, e.g. from the models module',
        );
      return e;
    },
  };

  const tables = new Map<string, AnyTable>();
  const getTable = (model: Model) => {
    const table = tables.get(model.name);
    if (!table) throw new Error(`Model ${model.name} is not passed to drizzleSchema`);
    return table;
  };
  for (const [name, model] of models) {
    assertSupported(model, dialect);
    const dbSchema = dbSchemaOf(model);
    if (dialect === 'postgresql') declarePgType(dbSchema, model.name, `table ${model.name}`);

    const tableFn = dbSchema ? getDbSchema(dbSchema).table : core[tableFunctionNames[dialect]];
    // Extra config is built lazily by drizzle, so foreign keys can reference tables declared later
    let table = tableFn(model.name, buildColumns(model, ctx), (t: AnyTable) =>
      buildTableExtras(model, ctx, t, directRelations[model.name] ?? [], getTable),
    );
    if (model.drizzleTable?.rls) table = table.enableRLS();
    tables.set(model.name, table);
    addExport(name, `table ${model.name}`, table);
  }

  for (const [name, model] of models) {
    const direct = directRelations[model.name] ?? [];
    const reverse = reverseRelations[model.name] ?? [];
    addExport(name + 'Relations', `relations of ${model.name}`, buildRelations(model, direct, reverse, getTable));
  }

  return result as DrizzleSchema<D, T>;
};

/**
 * The names of the passed enums a column of the passed models uses: what a schema file of whole modules passes to
 * {@link drizzleSchema}, not e.g. an enum used in a JSON column only. Of a column's enum derived from a passed one,
 * e.g. with `$expose`, the name of the passed one. Empty but for PostgreSQL, the only dialect with enum types.
 */
export const columnEnumNames = (dialect: DrizzleDialect, schemas: Record<string, Schema>): Set<string> => {
  const used = new Set<string>();
  if (dialect !== 'postgresql') return used;
  const names = new Map<Schema, string>();
  for (const [name, s] of Object.entries(schemas)) if (s instanceof Enum && !names.has(s)) names.set(s, name);

  const core = getDialectCore('postgresql');
  // The columns decide which enums they use: built as drizzleSchema does, noting the enums they ask for
  const ctx: DrizzleContext<'postgresql'> = {
    dialect,
    core,
    pgEnum: (schema) => {
      const exported = sameDbEnumAncestors(schema).find((s) => names.has(s));
      if (exported) used.add(names.get(exported)!);
      return core.pgEnum('placeholder', Object.keys(schema.values) as [string, ...string[]]);
    },
  };
  for (const model of Object.values(schemas)) {
    if (!(model instanceof Model)) continue;
    assertSupported(model, dialect);
    buildColumns(model, ctx);
  }
  return used;
};

/** Registers the dialect and returns `drizzleSchema` bound to it, for entry points like `@supschema/drizzle/mysql` */
export const dialectDrizzleSchema = <D extends DrizzleDialect>(dialect: D, core: DialectCores[D]) => {
  registerDialect(dialect, core);
  /** Creates drizzle tables, relations, enums and database schemas from supschema models */
  return <T extends Record<string, Schema>>(schemas: T): DrizzleSchema<D, T> => drizzleSchema(dialect, schemas);
};
