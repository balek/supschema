// Type-only: the core of a dialect is loaded by its entry point only, see `DialectCores`
import type * as pg from 'drizzle-orm/pg-core';
import type * as mysql from 'drizzle-orm/mysql-core';
import type * as sqlite from 'drizzle-orm/sqlite-core';

export type DrizzleDialect = 'postgresql' | 'mysql' | 'sqlite';

export interface DialectColumns {
  postgresql: pg.PgColumnBuilderBase;
  mysql: mysql.MySqlColumnBuilderBase;
  sqlite: sqlite.SQLiteColumnBuilderBase;
}

/**
 * Dialects used by the application. Registered by importing a dialect entry point, e.g. `@supschema/drizzle/postgresql`,
 * so column and table settings are typed for that dialect only.
 */
export interface DrizzleDialects {}
/** Explicit dialect, takes precedence over {@link DrizzleDialects}, e.g. when several entry points are imported */
export interface DrizzleConfig {}
export type ConfiguredDialect = DrizzleConfig extends { dialect: infer D extends DrizzleDialect }
  ? D
  : keyof DrizzleDialects extends never
    ? DrizzleDialect
    : Extract<keyof DrizzleDialects, DrizzleDialect>;

/** drizzle-orm modules of the dialects, e.g. `drizzle-orm/pg-core` */
export interface DialectCores {
  postgresql: typeof pg;
  mysql: typeof mysql;
  sqlite: typeof sqlite;
}

const registeredDialects = new Map<DrizzleDialect, DialectCores[DrizzleDialect]>();
/**
 * Registers a dialect and its drizzle-orm module, called by its entry point. Only the entry point loads the module,
 * so other dialects aren't loaded.
 */
export const registerDialect = <D extends DrizzleDialect>(dialect: D, core: DialectCores[D]) => {
  registeredDialects.set(dialect, core);
};
/** Returns the drizzle-orm module of the dialect, registered by its entry point */
export const getDialectCore = <D extends DrizzleDialect>(dialect: D): DialectCores[D] => {
  const core = registeredDialects.get(dialect);
  if (!core) throw new Error(`Dialect ${dialect} is not loaded. Import \`@supschema/drizzle/${dialect}\``);
  return core as DialectCores[D];
};
/** Returns the only registered dialect or throws */
export const getRegisteredDialect = (): DrizzleDialect => {
  const [dialect, ...others] = registeredDialects.keys();
  if (!dialect || others.length)
    throw new Error(
      'Dialect is ambiguous. Import exactly one dialect entry point, e.g. `@supschema/drizzle/postgresql`, or pass the dialect explicitly',
    );
  return dialect;
};
