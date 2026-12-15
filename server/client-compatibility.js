import { PROTOCOL } from '../deploy/native/release.mjs';

export function clientCompatible(message, { native = false, builds } = {}) {
  if (!native && message.protocol === undefined && message.build === undefined) return true; // incumbent browser
  return message.protocol === PROTOCOL && typeof message.build === 'string' && Boolean(message.build) && (!builds || builds.has(message.build));
}
