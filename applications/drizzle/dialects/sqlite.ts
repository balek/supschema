import * as sqlite from 'drizzle-orm/sqlite-core';
import { dialectDrizzleSchema } from '../base/schema.js';

export * from '../index.js';

declare module '../base/dialect.js' {
  interface DrizzleDialects {
    sqlite: true;
  }
}

export const drizzleSchema = dialectDrizzleSchema('sqlite', sqlite);
