import { InferExtension } from '../base.js';

declare module '@supschema/common-types/Bytes.js' {
  interface Bytes extends InferExtension<Uint8Array> {}
}
