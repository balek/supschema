import {
  extractOptionsModification,
  getSchemaType,
  nodeModulesSchemaPathGetter,
  Schema,
  SchemaPathGetter,
} from '@supschema/core';
import {
  Children,
  render,
  stc,
  createContext,
  useContext,
  ReferenceOrContent,
  refkey,
  writeOutput,
} from '@alloy-js/core';
import { Output, StatementList } from '@alloy-js/core/stc';
import * as ts from '@alloy-js/typescript/stc';
import { isUnserializable, serializableEntries } from '@supschema/core/utils.js';
import { importRef } from '@supschema/codegen-utils/alloy-js-typescript.js';

export const ImportPathGetterContext = createContext<SchemaPathGetter>();

/** Source of a value. Functions can't be written and are left out, like `JSON.stringify` does: see `isUnserializable` */
export const SelfSourceValue = stc(({ value, declaration }: { value: unknown; declaration?: boolean }): Children => {
  if (typeof value !== 'object' || value === null) return ts.ValueExpression({ jsValue: value });

  let children: Children;
  if (value instanceof Schema) {
    const optionsModification = extractOptionsModification(value);
    if (optionsModification) {
      const options = serializableEntries(optionsModification.options);
      children = options.length
        ? ts.FunctionCallExpression({
            target: importRef('@supschema/core', 'modifyOpts' satisfies keyof typeof import('@supschema/core')),
            args: [optionsModification.originalSchema, Object.fromEntries(options)].map((a) =>
              SelfSourceValue({ value: a }),
            ),
          })
        : // Only unserializable options, e.g. drizzle column modifiers, or symbol keys were set
          SelfSourceValue({ value: optionsModification.originalSchema });
    } else {
      const importPathGetter = useContext(ImportPathGetterContext) ?? nodeModulesSchemaPathGetter;
      const type = getSchemaType(value);
      children = ts.FunctionCallExpression({
        target: importRef(importPathGetter(type.importMeta)),
        args: type.getConstructorArgs(value).map((a) => SelfSourceValue({ value: a })),
      });
    }
  } else if (Array.isArray(value)) {
    children = ts.ValueExpression({
      jsValue: value.filter((i) => !isUnserializable(i)).map((i) => SelfSourceValue({ value: i })),
    });
  } else {
    children = ts.ObjectExpression({
      jsValue: Object.fromEntries(serializableEntries(value).map(([k, v]) => [k, SelfSourceValue({ value: v })])),
    });
  }

  return declaration ? children : ReferenceOrContent({ refkey: refkey(value), children });
});

export const generateSelfSourceFilesOutput = (
  files: Record<string, Record<string, Schema>>,
  importPathGetter?: SchemaPathGetter,
) =>
  render(
    ImportPathGetterContext.ProviderStc({ value: importPathGetter }).children(
      Output().children(
        Object.entries(files).map(([path, schemas]) =>
          ts.SourceFile({ path }).children(
            StatementList({
              children: Object.entries(schemas).map(([name, s]) =>
                ts.VarDeclaration({
                  export: true,
                  name,
                  refkey: refkey(s),
                  initializer: SelfSourceValue({ value: s, declaration: true }),
                }),
              ),
            }),
          ),
        ),
      ),
    ),
  );

export const generateSelfSourceFiles = (
  files: Record<string, Record<string, Schema>>,
  importPathGetter?: SchemaPathGetter,
) => writeOutput(generateSelfSourceFilesOutput(files, importPathGetter));
