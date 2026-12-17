export type Evaluate<T> = T extends infer O ? { [K in keyof O]: O[K] } : never;

type ConstructorFn = ((...args: any[]) => object) | (new () => object);
export const findDescriptorInPrototypeChain = <T extends object, K extends keyof T>(
  self: T,
  key: K,
  stopAtConstructor?: ConstructorFn,
) => {
  let proto = self;

  while (proto && proto !== stopAtConstructor?.prototype) {
    const descriptor = Object.getOwnPropertyDescriptor(proto, key);
    if (descriptor) return descriptor;
    proto = Object.getPrototypeOf(proto);
  }
};

export const getSuper = <T extends object, K extends keyof T>(
  self: T,
  key: K,
  startingAncestorConstructor?: ConstructorFn,
): any extends T[K] ? never : T[K] | undefined => {
  const descriptor =
    findDescriptorInPrototypeChain(
      Object.getPrototypeOf(startingAncestorConstructor?.prototype ?? Object.getPrototypeOf(self)),
      key,
    ) ?? {};
  return descriptor.get ? descriptor.get.call(self) : descriptor.value;
};

export const callSuper = <K extends string, Args extends any[], T extends { [key in K]: (...args: Args) => any }>(
  self: T,
  key: K,
  startingAncestorConstructor: ConstructorFn,
  ...args: Args
): any extends T[K] ? never : ReturnType<T[K]> | undefined =>
  (getSuper(self, key, startingAncestorConstructor) as any)?.apply(self, args);

/**
 * Whether a value can't be written as source or serialized: a function, or a non-empty array or plain object holding
 * such values only. Serializers leave these values out, like `JSON.stringify` leaves out functions.
 */
export const isUnserializable = (v: unknown): boolean => {
  if (typeof v === 'function') return true;
  if (Array.isArray(v)) return v.length > 0 && v.every(isUnserializable);
  if (typeof v !== 'object' || v === null) return false;
  const proto = Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== null) return false;
  const values = Object.values(v);
  return values.length > 0 && values.every(isUnserializable);
};

/** Entries of an object without the unserializable values */
export const serializableEntries = (v: object) => Object.entries(v).filter(([, v]) => !isUnserializable(v));
