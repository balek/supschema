import * as mysql from 'drizzle-orm/mysql-core';
import { dialectDrizzleSchema } from '../base/schema.js';

export * from '../index.js';

declare module '../base/dialect.js' {
  interface DrizzleDialects {
    mysql: true;
  }
}

export const drizzleSchema = dialectDrizzleSchema('mysql', mysql);
