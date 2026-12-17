// Extends the schema types with drizzle columns
import './common-types/index.js';

export type { DialectColumns, DialectCores, DrizzleConfig, DrizzleDialect } from './base/dialect.js';
export {
  columnDef,
  dialectColumn,
  getDrizzleColumn,
  jsonColumnDef,
  UnsupportedDialectError,
  type ColumnFactories,
  type DrizzleColumnDef,
  type DrizzleColumnsOf,
  type DrizzleContext,
  type DrizzleExtended,
  type DrizzleExtension,
  type DrizzleNullableOf,
  type FactoryColumns,
  type InferJsonColumns,
  type JsonColumns,
} from './base/column.js';
export type { DrizzleTable, DrizzleTableOptions } from './base/table.js';
export type { DrizzleRelations } from './base/relations.js';
export { drizzleSchema, type DrizzleSchema } from './base/schema.js';
export { generateDrizzleSchemaFile, writeDrizzleSchemaFile, type DrizzleSchemaFileOptions } from './base/codegen.js';
