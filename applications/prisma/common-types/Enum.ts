import { extend } from '@supschema/core';
import { S } from '@supschema/common-types';
import { define, generateObjectDescription, PrismaExtension } from '../base.js';
import { callSuper } from '@supschema/core/utils.js';
import type {} from '@supschema/model-types/Enum.js';

declare module '@supschema/common-types/Enum.js' {
  interface Enum<V> extends PrismaExtension {}
}

extend(S.Enum, {
  $prisma(baseRef) {
    // A derived enum with other values or another database name is a separate enum
    const ref =
      baseRef &&
      baseRef.schema.values === this.values &&
      baseRef.schema.dbName === this.dbName &&
      baseRef.schema.dbSchema === this.dbSchema
        ? baseRef.ref
        : define('', () => ({
            type: 'enum',
            description: generateObjectDescription(this),
            enumerators: [
              ...Object.entries(this.values).flatMap(([key, meta]) => [
                ...(meta.description ? [{ type: 'comment', text: '/// ' + meta.description }] : []),
                { type: 'enumerator', name: key, comment: '/// ' + meta.title },
              ]),
              ...(this.dbName
                ? [
                    {
                      type: 'attribute',
                      kind: 'object',
                      name: 'map',
                      args: [{ type: 'attributeArgument', value: JSON.stringify(this.dbName) }],
                    },
                  ]
                : []),
              ...(this.dbSchema
                ? [
                    {
                      type: 'attribute',
                      kind: 'object',
                      name: 'schema',
                      args: [{ type: 'attributeArgument', value: JSON.stringify(this.dbSchema) }],
                    },
                  ]
                : []),
            ],
          }));

    return { ...callSuper(this, '$prisma', S.Enum, baseRef), fieldType: ref };
  },
});
