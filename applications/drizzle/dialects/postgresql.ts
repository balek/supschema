import * as pg from 'drizzle-orm/pg-core';
import { dialectDrizzleSchema } from '../base/schema.js';

export * from '../index.js';

declare module '../base/dialect.js' {
  interface DrizzleDialects {
    postgresql: true;
  }
}

export const drizzleSchema = dialectDrizzleSchema('postgresql', pg);
