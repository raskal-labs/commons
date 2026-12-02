import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ID_KINDS, validateId, validateRoomManifest, validatePlacementOverride,
  effectiveTransform, validatePlacementIntent, authorizePlacementIntent } from './contracts.js';
const fixture = JSON.parse(readFileSync(new URL('./fixtures/contracts/room-v1.json', import.meta.url)));
const copy = () => structuredClone(fixture);
const override = () => ({schemaVersion:1, worldId:fixture.worldId, roomId:fixture.roomId,
  roomRevision:fixture.revision, placementId:fixture.placements[0].placementId, stateRevision:7,
  transform:{position:[-3.25,0,4.5], rotationRadians:[0,0.5,0], scale:[1,1,1]}});
const intent = () => {
  const {stateRevision, ...value} = override();
  return {...value, type:'placement.set', requestId:'request-1', expectedRevision:stateRevision};
};
const context = () => ({actorId:'actor-1', sessionId:'session-1', worldId:fixture.worldId,
  roomId:fixture.roomId, roomRevision:fixture.revision, placementId:fixture.placements[0].placementId,
  stateRevision:7, canEdit:true, spatiallyAllowed:true});

test('opaque IDs preserve existing UUIDs and aliases without coercion across identity kinds', () => {
  for (const kind of ID_KINDS) {
    for (const id of ['founding-hall', 'founding-hall.chair', 'AbC:1', 'ad18b801-df66-4e13-a144-23bd19ab1f61']) {
      assert.equal(validateId(kind, id), id);
    }
    for (const id of ['', 1, null, '../private', ' account', 'a\n', 'a'.repeat(129)]) {
      assert.throws(() => validateId(kind, id), TypeError);
    }
  }
  assert.throws(() => validateId('credential', 'token'), TypeError);
});

test('representative partial room fixture pins exact existing assets and original avatar revisions', () => {
  assert.equal(validateRoomManifest(fixture), fixture);
  const catalog = JSON.parse(readFileSync(new URL('../client/assets/avatars/catalog.json', import.meta.url)));
  for (const asset of fixture.assets) {
    const bytes = readFileSync(new URL('../' + asset.path, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), asset.sha256);
    if (asset.path.endsWith('.glb')) {
      const model = asset.assetId.replace(/-hands$/, '');
      assert.equal(asset.revision, catalog.models[model].assetRevision);
    }
  }
  const another = copy();
  another.placements.push({...structuredClone(another.placements[0]), placementId:'another-chair', aliases:[]});
  another.assets[0].dependencies = [{assetId:'bridge-officer', revision:1}];
  another.assets[0].anchors = [{id:'seat', transform:{position:[0,0.5,0], rotationRadians:[0,0,0], scale:[1,1,1]}}];
  assert.doesNotThrow(() => validateRoomManifest(another));
});

test('manifest rejects unsupported versions, malformed transforms and ambiguous or unresolved identity', () => {
  const changes = [
    x => x.schemaVersion = 2, x => x.schemaVersion = '1', x => x.coordinates = 'z-up',
    x => x.placements.push(structuredClone(x.placements[0])),
    x => x.assets.push(structuredClone(x.assets[0])),
    x => x.placements[0].asset.revision = 'missing',
    x => x.placements[0].asset = {assetId:'bridge-officer',revision:'1'},
    x => x.assets[0].dependencies.push({assetId:'missing',revision:1}),
    x => x.assets[0].sha256 = 'invented', x => x.assets[0].path = '../secret',
    x => x.assets[0].provenance.author = '',
    x => x.placements[0].authoredTransform.position = [0,0],
    x => x.placements[0].authoredTransform.rotationRadians[0] = NaN,
    x => x.placements[0].authoredTransform.scale[0] = 0,
    x => x.placements[0].mutableTransform = {},
    x => x.placements.push({...structuredClone(x.placements[0]), placementId:'other'}),
    x => x.assets[0].revision = -1,
  ];
  for (const change of changes) {
    const value = copy(); change(value);
    assert.throws(() => validateRoomManifest(value), TypeError);
  }
  for (const value of [null, [], {}, 'manifest']) assert.throws(() => validateRoomManifest(value), TypeError);
});

test('mutable overrides retain authored defaults, placement identity and exact room revision', () => {
  const before = JSON.stringify(fixture);
  const value = override();
  validatePlacementOverride(value, fixture);
  assert.deepEqual(effectiveTransform(fixture, value.placementId), fixture.placements[0].authoredTransform);
  const result = effectiveTransform(fixture, value.placementId, value);
  assert.deepEqual(result.position, [-3.25,0,4.5]);
  result.position[0] = 99;
  assert.equal(value.transform.position[0], -3.25);
  assert.equal(JSON.stringify(fixture), before);
  for (const changes of [{worldId:'elsewhere'}, {roomId:'elsewhere'}, {roomRevision:2},
    {placementId:'missing'}, {stateRevision:-1}, {asset:{assetId:'replacement',revision:1}}]) {
    assert.throws(() => validatePlacementOverride({...value,...changes}, fixture), TypeError);
  }
});

test('v1 intent requires version and revision; authority comes only from trusted server context', () => {
  assert.equal(validatePlacementIntent(intent()).type, 'placement.set');
  assert.deepEqual(authorizePlacementIntent(intent(), context()),
    {actorId:'actor-1',sessionId:'session-1',requestId:'request-1'});
  for (const changes of [{schemaVersion:undefined}, {schemaVersion:2}, {type:'place'},
    {expectedRevision:'7'}, {actorId:'spoofed'}, {sessionId:'spoofed'}, {canEdit:true}, {requestId:''}]) {
    assert.throws(() => validatePlacementIntent({...intent(), ...changes}), TypeError);
  }
  for (const changes of [{actorId:null}, {sessionId:null}, {canEdit:false}, {canEdit:1},
    {spatiallyAllowed:false}, {stateRevision:8}, {roomRevision:'later'}, {roomId:'other'},
    {worldId:'other'}, {placementId:'other'}]) {
    assert.throws(() => authorizePlacementIntent(intent(), {...context(),...changes}), TypeError);
  }
});
