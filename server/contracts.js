// Portable contract v1. Pure validation only; no database, network or policy activation.
export const CONTRACT_VERSION = 1;
export const ID_KINDS = Object.freeze([
  'world', 'environment', 'actor', 'character', 'session', 'room', 'asset',
  'placement', 'itemDefinition', 'ownedItem', 'release', 'checkpoint',
]);
const fail = message => { throw new TypeError(message); };
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
function shape(value, required, optional = []) {
  if (!object(value) || required.some(key => !Object.hasOwn(value, key)) ||
      Object.keys(value).some(key => !required.includes(key) && !optional.includes(key))) fail('Invalid fields');
}
function text(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 512 || /[\u0000-\u001f\u007f]/.test(value)) fail('Invalid text');
}
export function validateId(kind, value) {
  if (!ID_KINDS.includes(kind) || typeof value !== 'string' ||
      !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(value)) fail('Invalid stable ID');
  return value;
}
function revision(value) {
  if (!(Number.isSafeInteger(value) && value >= 0) &&
      !(typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(value))) fail('Invalid revision');
}
function version(value) {
  if (value !== CONTRACT_VERSION) fail('Unsupported contract version');
}
function list(value, check) {
  if (!Array.isArray(value)) fail('Expected array');
  value.forEach(check);
}
function vector(value, positive = false) {
  if (!Array.isArray(value) || value.length !== 3 ||
      !value.every(n => Number.isFinite(n) && (!positive || n > 0))) fail('Invalid vector');
}
function counter(value) {
  if (!Number.isSafeInteger(value) || value < 0) fail('Invalid state revision');
}
export function validateTransform(value) {
  shape(value, ['position', 'rotationRadians', 'scale']);
  vector(value.position);
  vector(value.rotationRadians);
  vector(value.scale, true);
  return value;
}
function ref(value) {
  shape(value, ['assetId', 'revision']);
  validateId('asset', value.assetId);
  revision(value.revision);
}
const refKey = value => JSON.stringify([value.assetId, value.revision]);
function aliases(value) {
  const seen = new Set();
  list(value, alias => {
    shape(alias, ['source', 'id']);
    text(alias.source);
    text(alias.id);
    const key = JSON.stringify([alias.source, alias.id]);
    if (seen.has(key)) fail('Duplicate alias');
    seen.add(key);
  });
}
export function validateRoomManifest(value) {
  shape(value, ['schemaVersion', 'worldId', 'roomId', 'revision', 'coordinates', 'aliases', 'assets', 'placements']);
  version(value.schemaVersion);
  validateId('world', value.worldId);
  validateId('room', value.roomId);
  revision(value.revision);
  if (value.coordinates !== 'godot-rh-y-up-metres') fail('Unsupported coordinates');
  aliases(value.aliases);
  const assets = new Map();
  list(value.assets, asset => {
    shape(asset, ['assetId', 'revision', 'sha256', 'path', 'provenance', 'dependencies', 'pivot', 'anchors']);
    ref({ assetId: asset.assetId, revision: asset.revision });
    if (typeof asset.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(asset.sha256)) fail('Invalid SHA-256');
    text(asset.path);
    if (asset.path.startsWith('/') || asset.path.includes('\\') ||
        asset.path.split('/').some(part => !part || part === '.' || part === '..')) fail('Invalid relative asset path');
    shape(asset.provenance, ['source', 'sourceRevision', 'author', 'licence']);
    text(asset.provenance.source);
    for (const key of ['sourceRevision', 'author', 'licence']) {
      if (asset.provenance[key] !== null) text(asset.provenance[key]);
    }
    list(asset.dependencies, ref);
    vector(asset.pivot);
    const anchors = new Set();
    list(asset.anchors, anchor => {
      shape(anchor, ['id', 'transform']);
      validateId('placement', anchor.id);
      if (anchors.has(anchor.id)) fail('Duplicate anchor');
      anchors.add(anchor.id);
      validateTransform(anchor.transform);
    });
    const key = refKey(asset);
    if (assets.has(key)) fail('Duplicate asset revision');
    assets.set(key, asset);
  });
  for (const asset of assets.values()) {
    for (const dependency of asset.dependencies) {
      if (!assets.has(refKey(dependency))) fail('Unresolved asset dependency');
    }
  }
  const placements = new Set();
  const legacy = new Set();
  list(value.placements, placement => {
    shape(placement, ['placementId', 'asset', 'authoredTransform', 'aliases']);
    validateId('placement', placement.placementId);
    if (placements.has(placement.placementId)) fail('Duplicate placement ID');
    placements.add(placement.placementId);
    ref(placement.asset);
    if (!assets.has(refKey(placement.asset))) fail('Unresolved asset revision');
    validateTransform(placement.authoredTransform);
    aliases(placement.aliases);
    for (const alias of placement.aliases) {
      const key = JSON.stringify([alias.source, alias.id]);
      if (legacy.has(key)) fail('Ambiguous placement alias');
      legacy.add(key);
    }
  });
  return value;
}
export function validatePlacementOverride(value, manifest) {
  validateRoomManifest(manifest);
  shape(value, ['schemaVersion', 'worldId', 'roomId', 'roomRevision', 'placementId', 'stateRevision', 'transform']);
  version(value.schemaVersion);
  counter(value.stateRevision);
  if (value.worldId !== manifest.worldId || value.roomId !== manifest.roomId ||
      value.roomRevision !== manifest.revision ||
      !manifest.placements.some(p => p.placementId === value.placementId)) fail('Override scope mismatch');
  validateTransform(value.transform);
  return value;
}
export function effectiveTransform(manifest, placementId, override = null) {
  validateRoomManifest(manifest);
  const placement = manifest.placements.find(p => p.placementId === placementId);
  if (!placement) fail('Unknown placement');
  if (override !== null) {
    validatePlacementOverride(override, manifest);
    if (override.placementId !== placementId) fail('Override placement mismatch');
  }
  return structuredClone(override === null ? placement.authoredTransform : override.transform);
}
// A deliberately narrow future wire intent, not accepted by the current /world handler.
export function validatePlacementIntent(value) {
  shape(value, ['schemaVersion', 'type', 'requestId', 'worldId', 'roomId', 'roomRevision',
    'placementId', 'expectedRevision', 'transform']);
  version(value.schemaVersion);
  if (value.type !== 'placement.set') fail('Unsupported intent');
  for (const kind of ['world', 'room', 'placement']) validateId(kind, value[kind + 'Id']);
  // Request IDs use the same opaque identifier syntax, with operation-specific scope.
  validateId('session', value.requestId);
  revision(value.roomRevision);
  counter(value.expectedRevision);
  validateTransform(value.transform);
  return value;
}
export function authorizePlacementIntent(intent, context) {
  validatePlacementIntent(intent);
  // context is loaded by the server, never merged from the incoming JSON.
  shape(context, ['actorId', 'sessionId', 'worldId', 'roomId', 'roomRevision',
    'placementId', 'stateRevision', 'canEdit', 'spatiallyAllowed']);
  validateId('actor', context.actorId);
  validateId('session', context.sessionId);
  counter(context.stateRevision);
  if (context.canEdit !== true || context.spatiallyAllowed !== true ||
      context.worldId !== intent.worldId || context.roomId !== intent.roomId ||
      context.roomRevision !== intent.roomRevision || context.placementId !== intent.placementId ||
      context.stateRevision !== intent.expectedRevision) fail('Unauthorized or stale intent');
  return { actorId: context.actorId, sessionId: context.sessionId, requestId: intent.requestId };
}
