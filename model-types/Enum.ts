import type {} from '@supschema/common-types/Enum.js';

declare module '@supschema/common-types/Enum.js' {
  interface Enum<V> {
    /** Database schema of the enum type, for databases with named enum types like PostgreSQL */
    dbSchema?: string;
    /** Database name of the enum type, the application's default name if omitted. The name in code stays the same */
    dbName?: string;
  }
}
