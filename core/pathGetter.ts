export type SchemaPathGetter = (importMeta: ImportMeta) => string;
// Resolved lazily: `import.meta.url` is undefined when the module is transpiled to CommonJS without replacing it,
// e.g. by ts-jest or Babel, so importing the package doesn't fail
let nodeModulesPath: string | undefined;
export const nodeModulesSchemaPathGetter: SchemaPathGetter = (m) => {
  nodeModulesPath ??= new URL('../..', import.meta.url).href;
  return m.url
    .replace(nodeModulesPath, '')
    .replace(/\.ts$/, '')
    .replace(/\/index$/, '');
};
