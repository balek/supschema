import type { $Type } from 'drizzle-orm';
import type * as pg from 'drizzle-orm/pg-core';
import type * as mysql from 'drizzle-orm/mysql-core';
import type * as sqlite from 'drizzle-orm/sqlite-core';
import type { S } from '@supschema/common-types';
import type { Infer } from '@supschema/ts-infer';
import type { ConfiguredDialect, DialectColumns, DialectCores, DrizzleDialect } from './dialect.js';

export interface DrizzleContext<D extends DrizzleDialect = DrizzleDialect> {
  dialect: D;
  /** drizzle-orm module of the dialect, e.g. `drizzle-orm/pg-core` */
  core: DialectCores[D];
  /** Returns the PostgreSQL enum declared for the schema */
  pgEnum(schema: S.Enum): pg.PgEnum<[string, ...string[]]>;
}

export interface DrizzleColumnDef<C extends DialectColumns = DialectColumns, N extends boolean = boolean> {
  column<D extends DrizzleDialect>(ctx: DrizzleContext<D>): C[D];
  nullable: N;
}

/**
 * Drizzle column of a schema type, implemented as the `$drizzleBaseColumn` getter, e.g. with `columnDef`.
 * The getter returns the column without `$drizzle` modifiers: read it with `getDrizzleColumn`.
 */
export interface DrizzleExtension<
  C extends DialectColumns | undefined = DialectColumns | undefined,
  N extends boolean = false,
> {
  $drizzleBaseColumn: [C] extends [DialectColumns] ? DrizzleColumnDef<C, N> : undefined;
}
export interface DrizzleExtended<C extends DialectColumns = DialectColumns, N extends boolean = boolean> {
  $drizzleBaseColumn: DrizzleColumnDef<C, N>;
}

/** Thrown when a schema has no column for the dialect */
export class UnsupportedDialectError extends Error {}

/** Column builders per dialect, created with the dialect's module, e.g. `(pg) => pg.integer()` */
export type ColumnFactories = { [D in DrizzleDialect]?: (core: DialectCores[D]) => DialectColumns[D] };
export type FactoryColumns<F extends ColumnFactories> = {
  [D in DrizzleDialect]: F[D] extends ((core: never) => infer C extends DialectColumns[D]) ? C : never;
};

/** Creates the column with the factory of the context's dialect, throws for dialects without one */
export const dialectColumn = (ctx: DrizzleContext, factories: ColumnFactories) => {
  const factory = factories[ctx.dialect] as ((core: DialectCores[DrizzleDialect]) => unknown) | undefined;
  if (!factory) throw new UnsupportedDialectError(`Dialect ${ctx.dialect} is not supported`);
  return factory(ctx.core);
};

/** Column definition of a non-nullable scalar type with a fixed builder per dialect */
export const columnDef = <F extends ColumnFactories>(factories: F): DrizzleColumnDef<FactoryColumns<F>, false> => ({
  column: (ctx) => dialectColumn(ctx, factories) as never,
  nullable: false,
});

export declare const DRIZZLE_COLUMNS: unique symbol;
/**
 * Type-only marker of the columns set by `$drizzle`. It is added as an intersection instead of replacing
 * `$drizzleBaseColumn`, so methods returning `this` keep the modified type. When the marker is added several times,
 * the property is an intersection of functions, and the last one, i.e. the latest modifier, is inferred.
 */
export interface DrizzleColumnsMarker<C extends DialectColumns> {
  readonly [DRIZZLE_COLUMNS]?: () => C;
}

/** Column types of a schema, taking `$drizzle` modifiers into account */
export type DrizzleColumnsOf<T> = T extends { readonly [DRIZZLE_COLUMNS]?: () => infer C extends DialectColumns }
  ? C
  : T extends DrizzleExtended<infer C>
    ? C
    : never;
/** Whether the column of a schema is nullable */
export type DrizzleNullableOf<T> = T extends DrizzleExtended<DialectColumns, infer N> ? N : never;

/** Schema with the column builder replaced by the result of a `$drizzle` modifier */
export type WithDrizzleColumn<T, R> = T &
  DrizzleColumnsMarker<{
    [D in DrizzleDialect]: D extends ConfiguredDialect ? Extract<R, DialectColumns[D]> : DrizzleColumnsOf<T>[D];
  }>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- column builders of different dialects share no usable type
export type DrizzleColumnModifier = (column: any) => unknown;

export const DRIZZLE_COLUMN_MODIFIERS: unique symbol = Symbol('drizzleColumnModifiers');

declare module '@supschema/common-types/DataValue.js' {
  interface DataValue {
    /** Modifiers of the drizzle column, applied in order. Set through `$drizzle` only. */
    readonly [DRIZZLE_COLUMN_MODIFIERS]?: DrizzleColumnModifier[];
    /**
     * Returns a schema with the drizzle column modified, e.g. `S.Int32().$drizzle((c) => c.default(0))`.
     * The modifier is applied before `.notNull()`, `.primaryKey()` and `.unique()`, which are added by the table.
     */
    $drizzle<T extends DrizzleExtended, R extends DialectColumns[ConfiguredDialect]>(
      this: T,
      modify: (column: DrizzleColumnsOf<T>[ConfiguredDialect]) => R,
    ): WithDrizzleColumn<T, R>;
  }
}

type ColumnSchema = {
  /** Column of the schema type, without modifiers */
  $drizzleBaseColumn?: DrizzleColumnDef;
  /** Modifiers of this schema, set by `$drizzle` */
  readonly [DRIZZLE_COLUMN_MODIFIERS]?: DrizzleColumnModifier[];
};
/** Column of the schema with its `$drizzle` modifiers applied, undefined if its type has no column. */
export const getDrizzleColumn = <S extends ColumnSchema>(schema: S): S['$drizzleBaseColumn'] => {
  const def = schema.$drizzleBaseColumn;
  const modifiers = schema[DRIZZLE_COLUMN_MODIFIERS];
  if (!def || !modifiers?.length) return def;
  const column = (ctx: DrizzleContext) =>
    modifiers.reduce<unknown>((column, modify) => modify(column), def.column(ctx)) as never;
  return { ...def, column } as S['$drizzleBaseColumn'];
};

export interface JsonColumns<T> {
  postgresql: $Type<pg.PgJsonbBuilderInitial<''>, T>;
  mysql: $Type<mysql.MySqlJsonBuilderInitial<''>, T>;
  sqlite: $Type<sqlite.SQLiteTextJsonBuilderInitial<''>, T>;
}
/** Columns of a schema stored as JSON, typed with the value type inferred by `@supschema/ts-infer` */
export type InferJsonColumns<S> = JsonColumns<Infer<S>>;

/** Column definition of a value stored as JSON, e.g. an object or a tuple. Typed by the schema's interface */
export const jsonColumnDef = (): DrizzleColumnDef<never, false> => ({
  column: (ctx) => jsonColumn(ctx) as never,
  nullable: false,
});

export const jsonColumn = (ctx: DrizzleContext) =>
  dialectColumn(ctx, {
    postgresql: (pg) => pg.jsonb(),
    mysql: (mysql) => mysql.json(),
    sqlite: (sqlite) => sqlite.text({ mode: 'json' }),
  });
