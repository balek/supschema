import { sql, type BuildColumns, type BuildExtraConfigColumns, type NotNull } from 'drizzle-orm';
import type * as pg from 'drizzle-orm/pg-core';
import type * as mysql from 'drizzle-orm/mysql-core';
import type * as sqlite from 'drizzle-orm/sqlite-core';
import { mapValues } from 'remeda';
import type { Model, ModelRelation, ReferentialAction } from '@supschema/model-types';
import type { ConfiguredDialect, DialectColumns, DrizzleDialect } from './dialect.js';
import {
  getDrizzleColumn,
  UnsupportedDialectError,
  type DrizzleColumnsOf,
  type DrizzleContext,
  type DrizzleExtended,
  type DrizzleNullableOf,
} from './column.js';

type PropertyColumn<T, D extends DrizzleDialect> = T extends DrizzleExtended
  ? DrizzleNullableOf<T> extends true
    ? DrizzleColumnsOf<T>[D]
    : NotNull<DrizzleColumnsOf<T>[D]>
  : never;
type PropertiesColumns<P, D extends DrizzleDialect> = { [K in keyof P]: PropertyColumn<P[K], D> };

type ExtraConfigColumns<Name extends string, P, D extends DrizzleDialect> = D extends DrizzleDialect
  ? PropertiesColumns<P, D> extends infer C extends Record<string, DialectColumns[D]>
    ? BuildExtraConfigColumns<Name, C, { postgresql: 'pg'; mysql: 'mysql'; sqlite: 'sqlite' }[D]>
    : never
  : never;

interface TableExtraConfigValues {
  postgresql: pg.PgTableExtraConfigValue;
  mysql: mysql.MySqlTableExtraConfigValue;
  sqlite: sqlite.SQLiteTableExtraConfigValue;
}

/** Drizzle table settings of a model */
export interface DrizzleTableOptions<Name extends string = string, P = Record<string, unknown>> {
  /**
   * Enables row level security, PostgreSQL only. Tables with policies in `extraConfig` have it enabled by drizzle-kit
   * anyway, with this option it stays enabled without policies
   */
  rls?: boolean;
  /** Additional indexes, checks, policies, etc. Returned values are added to ones generated from the model */
  extraConfig?: (t: ExtraConfigColumns<Name, P, ConfiguredDialect>) => TableExtraConfigValues[ConfiguredDialect][];
}

declare module '@supschema/model-types/Model.js' {
  interface Model<Name, P> {
    drizzleTable?: DrizzleTableOptions<Name, P>;
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any -- column builders of different dialects share no usable type */
export type AnyBuilder = any;
export type AnyTable = any;
export type AnyDbSchema = any;
/* eslint-enable @typescript-eslint/no-explicit-any */

export interface ModelLike {
  name: string;
  key: unknown[];
  properties: Record<string, unknown>;
}

type ModelColumns<M extends ModelLike, D extends DrizzleDialect> = PropertiesColumns<M['properties'], D>;

export type DrizzleTable<D extends DrizzleDialect, M extends ModelLike> = {
  postgresql: pg.PgTableWithColumns<{
    name: M['name'];
    schema: string | undefined;
    columns: BuildColumns<M['name'], ModelColumns<M, 'postgresql'>, 'pg'>;
    dialect: 'pg';
  }>;
  mysql: mysql.MySqlTableWithColumns<{
    name: M['name'];
    schema: string | undefined;
    columns: BuildColumns<M['name'], ModelColumns<M, 'mysql'>, 'mysql'>;
    dialect: 'mysql';
  }>;
  sqlite: sqlite.SQLiteTableWithColumns<{
    name: M['name'];
    schema: undefined;
    columns: BuildColumns<M['name'], ModelColumns<M, 'sqlite'>, 'sqlite'>;
    dialect: 'sqlite';
  }>;
}[D];

export const tableFunctionNames = { postgresql: 'pgTable', mysql: 'mysqlTable', sqlite: 'sqliteTable' } as const;

/** Throws for model settings the dialect doesn't support */
export const assertSupported = (model: Model, dialect: DrizzleDialect) => {
  if (model.view) throw new Error(`Model ${model.name} is a view, views are not supported by drizzle yet`);
  if (model.drizzleTable?.rls && dialect !== 'postgresql')
    throw new Error(`Model ${model.name}: row level security is supported by PostgreSQL only`);
  if (dialect === 'mysql' && [...(model.uniques ?? []), ...(model.indexes ?? [])].some((i) => i.where))
    throw new Error('Partial indexes are not supported by MySQL');
};

/** Column builders of the model's properties with primary key, not null and unique constraints */
export const buildColumns = (model: Model, ctx: DrizzleContext) => {
  const singleKey = model.key.length === 1 ? model.key[0] : undefined;
  return mapValues(model.properties, (prop, key) => {
    const def = getDrizzleColumn(prop as Partial<DrizzleExtended>);
    if (!def) throw new Error(`Property ${model.name}.${key} is not supported by drizzle`);

    let column: AnyBuilder;
    try {
      column = def.column(ctx);
    } catch (e) {
      const message = `Property ${model.name}.${key}: ${(e as Error).message}`;
      throw e instanceof UnsupportedDialectError
        ? new UnsupportedDialectError(message, { cause: e })
        : new Error(message, { cause: e });
    }
    if (key === singleKey) column = column.primaryKey();
    else if (!def.nullable) column = column.notNull();
    if ('unique' in prop && prop.unique) column = column.unique();
    return column;
  });
};

const referentialActions: Record<ReferentialAction, 'cascade' | 'restrict' | 'no action' | 'set null' | 'set default'> =
  {
    Cascade: 'cascade',
    Restrict: 'restrict',
    NoAction: 'no action',
    SetNull: 'set null',
    SetDefault: 'set default',
  };

/** Extra config of the model's table: composite primary key, uniques, indexes, foreign keys and `drizzleTable` */
export const buildTableExtras = (
  model: Model,
  ctx: DrizzleContext,
  t: AnyTable,
  relations: ModelRelation[],
  getTable: (model: Model) => AnyTable,
) => {
  const { dialect } = ctx;
  const core = ctx.core as AnyBuilder;
  const cols = (fields: (string | number | symbol)[]) => fields.map((f) => t[f]);
  // Without a name PostgreSQL uses the default names of drizzle, MySQL and SQLite require a name
  const indexName = (index: { name?: string; fields: (string | number | symbol)[] }, suffix: string) =>
    index.name ?? (dialect === 'postgresql' ? undefined : [model.name, ...index.fields, suffix].join('_'));
  const where = (builder: AnyBuilder, condition: string | undefined) =>
    condition ? builder.where(sql.raw(condition)) : builder;

  const extras: unknown[] = [];
  if (model.key.length > 1) extras.push(core.primaryKey({ columns: cols(model.key) }));
  for (const u of model.uniques ?? [])
    extras.push(where(core[u.where ? 'uniqueIndex' : 'unique'](indexName(u, 'unique')).on(...cols(u.fields)), u.where));
  for (const i of model.indexes ?? [])
    extras.push(where(core.index(indexName(i, 'index') as string).on(...cols(i.fields)), i.where));
  for (const rel of relations) {
    let fk = core.foreignKey({
      columns: cols(rel.fields),
      // Self references must use columns of the table being built
      foreignColumns:
        rel.otherModel === rel.model ? cols(rel.otherFields) : rel.otherFields.map((f) => getTable(rel.otherModel)[f]),
      ...(rel.map ? { name: rel.map } : {}),
    });
    if (rel.onDelete) fk = fk.onDelete(referentialActions[rel.onDelete]);
    if (rel.onUpdate) fk = fk.onUpdate(referentialActions[rel.onUpdate]);
    extras.push(fk);
  }
  extras.push(...(model.drizzleTable?.extraConfig?.(t as never) ?? []));
  return extras;
};
