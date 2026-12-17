import { createType, defineConstructor, extend, Schema, SchemaOptions } from '@supschema/core';
import Model from './Model.js';

export type ReferentialAction = 'Cascade' | 'Restrict' | 'NoAction' | 'SetNull' | 'SetDefault';

export interface ModelRelation<
  Model1 extends Model = Model,
  Name1 extends string = string,
  // Mod1 extends RelationModificator = RelationModificator,
  Model2 extends Model = Model,
  Name2 extends string = string,
  // Mod2 extends RelationModificator = RelationModificator,
> extends Schema {
  model: Model1;
  name: Name1;
  fields: string[];
  // fromType: Mod1;
  otherModel: Model2;
  otherName: Name2;
  otherFields: string[];
  // toType: Mod2;
  onDelete?: ReferentialAction;
  onUpdate?: ReferentialAction;
  map?: string;
  /** The same relation seen from the other model. Computed, so it is not an option */
  readonly rev: ModelRelation<Model2, Name2, Model1, Name1>;
}

export const ModelRelation = createType(
  import.meta,
  Schema,
  defineConstructor(
    <
      Model1 extends Model,
      Name1 extends string,
      // Mod1 extends RelationModificator,
      Model2 extends Model,
      Name2 extends string,
      // Mod2 extends RelationModificator,
    >(
      model: Model1,
      name: Name1,
      fields: (keyof Model1['properties'] & string)[],
      // fromType: Mod1,
      otherModel: Model2,
      otherName: Name2,
      otherFields: (keyof Model2['properties'] & string)[],
      // toType: Mod2,
      opts?: Omit<
        SchemaOptions<ModelRelation<Model1, Name1, Model2, Name2>>,
        'model' | 'name' | 'fields' | 'otherModel' | 'otherName' | 'otherFields' | 'rev'
      >,
    ) =>
      ({
        model: model,
        name: name,
        fields: fields,
        // fromType,
        otherModel: otherModel,
        otherName: otherName,
        otherFields: otherFields,
        // toType,
        ...opts,
      }) as SchemaOptions<ModelRelation<Model1, Name1, Model2, Name2>>,
  ),
  ({ model, name, fields, otherModel, otherName, otherFields, ...opts }) =>
    [model, name, fields, otherModel, otherName, otherFields, opts] as const,
);

extend(ModelRelation, {
  get rev() {
    return ModelRelation(this.otherModel, this.otherName, this.otherFields, this.model, this.name, this.fields);
  },
});

export default ModelRelation;
