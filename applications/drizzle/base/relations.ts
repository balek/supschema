import { relations as drizzleRelations, type Many, type One, type Relations } from 'drizzle-orm';
import type { Model, ModelRelation } from '@supschema/model-types';
import type { AnyTable, ModelLike } from './table.js';

interface RelationLike<M1 extends string = string, N1 = string, M2 extends string = string, N2 = string> {
  model: { name: M1 };
  name: N1;
  otherModel: { name: M2 };
  otherName: N2;
  fields: string[];
}

type Values<T> = T[keyof T];

type DirectRelations<T, Name> = {
  [R in Values<T> as R extends RelationLike<Name & string, infer N1> ? N1 & string : never]: R extends RelationLike<
    string,
    unknown,
    infer M2
  >
    ? One<M2>
    : never;
};
type ReverseRelations<T, Name> = {
  [R in Values<T> as R extends RelationLike<string, unknown, Name & string, infer N2>
    ? N2 & string
    : never]: R extends RelationLike<infer M1> ? One<M1> | Many<M1> : never;
};
export type DrizzleRelations<T, M extends ModelLike> = Relations<
  M['name'],
  DirectRelations<T, M['name']> & ReverseRelations<T, M['name']>
>;

/** Returns true when the fields are guaranteed to identify at most one row of the model */
const isUniqueFieldSet = (model: Model, fields: string[]) => {
  const [singleField] = fields;
  const singleProperty = fields.length === 1 && singleField !== undefined ? model.properties[singleField] : undefined;
  return (
    model.key.every((k) => fields.includes(k as string)) ||
    (!!singleProperty && 'unique' in singleProperty && !!singleProperty.unique) ||
    !!model.uniques?.some((u) => !u.where && u.fields.every((f) => fields.includes(f as string)))
  );
};

/**
 * Name linking both sides of a relation for drizzle. drizzle finds the other side of a `many` relation by this name
 * among all relations of the other table, so it is qualified by the model owning the relation
 */
const relationName = (r: ModelRelation) => `${r.model.name}.${r.name}`;

/** Relations of the model for the relational query API, from relations it owns (direct) and refers to (reverse) */
export const buildRelations = (
  model: Model,
  direct: ModelRelation[],
  reverse: ModelRelation[],
  getTable: (model: Model) => AnyTable,
) => {
  const table = getTable(model);
  return drizzleRelations(table, ({ one, many }) => ({
    ...Object.fromEntries(
      direct.map((rel) => [
        rel.name,
        one(getTable(rel.otherModel), {
          fields: rel.fields.map((f) => table[f]) as [AnyTable],
          references: rel.otherFields.map((f) => getTable(rel.otherModel)[f]) as [AnyTable],
          relationName: relationName(rel),
        }),
      ]),
    ),
    ...Object.fromEntries(
      reverse.map((rel) => {
        const target = getTable(rel.model);
        if (!isUniqueFieldSet(rel.model, rel.fields))
          return [rel.otherName, many(target, { relationName: relationName(rel) })];
        // One-to-one: the fields of the relation in reverse
        return [
          rel.otherName,
          one(target, {
            fields: rel.otherFields.map((f) => table[f]) as [AnyTable],
            references: rel.fields.map((f) => target[f]) as [AnyTable],
            relationName: relationName(rel),
          }),
        ];
      }),
    ),
  }));
};
