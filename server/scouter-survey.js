// Deliberately synthetic offline rehearsal. No production call site, schema or content grant.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve, sep} from 'node:path';
import {validateId} from './contracts.js';
export const syntheticSpecimen = Object.freeze({
  id:'synthetic-calibration-block-v1', revision:1, name:'Synthetic calibration block',
  provenance:'Authored test primitive for COM-scouter-os-v01-20261212; not a real Shield Stone',
  assignment:'Follow the fixture route, deliberately scan the synthetic block, then save and attach one photo.',
  position:Object.freeze({x:20.875,z:.125}),
});

export function openSyntheticSurvey({db, log, scope, capturesDirectory, navigation, observe, fixture}) {
  if (fixture !== true || !(scope.worldId === 'commons-scouter-synthetic' || scope.worldId === 'commons-transmission-review' && scope.environmentId === 'scouter-synthetic-fixture') || typeof observe !== 'function') {
    throw Error('Synthetic survey requires its isolated fixture scope and trusted observation adapter.');
  }
  const rows=db.prepare(`SELECT payload, type, occurred_at FROM audit_events
    WHERE world_id=? AND environment_id=? AND stream_id=? AND actor_id=?
    AND type IN ('survey.accepted','survey.deferred','specimen.scanned','survey.photo_associated') ORDER BY stream_seq`);
  const capture=db.prepare('SELECT * FROM captures WHERE id=?');
  function context(who) {
    for(const [kind,value] of [['actor',who.actorId],['character',who.characterId],['room',who.roomId],['session',who.roomRevision]])validateId(kind,value);
    if(who.roomId!=='genesis-garden' || !who.captureAuthorId)throw Error('Fixture resident/room is unavailable.');
    return {...who,roomId:who.roomId,roomRevision:who.roomRevision};
  }
  function state(who) {
    context(who);
    const result={specimen:syntheticSpecimen,accepted:false,deferred:false,scanned:false,complete:false,photo:null};
    for(const row of rows.all(scope.worldId,scope.environmentId,scope.streamId,who.actorId)) {
      const payload=JSON.parse(row.payload);
      if(payload.characterId!==who.characterId || payload.specimenId!==syntheticSpecimen.id)continue;
      if(row.type==='survey.accepted'){result.accepted=true;result.deferred=false;}
      if(row.type==='survey.deferred')result.deferred=true;
      if(row.type==='specimen.scanned'){result.scanned=true;result.discovered=row.occurred_at;}
      if(row.type==='survey.photo_associated'){result.complete=true;result.photo={id:payload.captureId,sha256:payload.sha256};}
    }
    return result;
  }
  const append=(who,type,fields={})=>log.commitTransmission(context(who),who.characterId,
    audit=>audit(type,{specimenId:syntheticSpecimen.id,revision:syntheticSpecimen.revision,...fields}));
  return {
    state,
    accept(who){const current=state(who);if(!current.accepted||current.deferred)append(who,'survey.accepted');return state(who);},
    defer(who){const current=state(who);if(!current.deferred&&!current.complete)append(who,'survey.deferred');return state(who);},
    scan(who,pose){
      const current=state(who);
      if(!current.accepted||current.deferred)throw Error('Accept the synthetic assignment first.');
      const target=syntheticSpecimen.position;
      if(!navigation.accepts(pose)||Math.hypot(pose.x-target.x,pose.z-target.z)>2||observe(who,pose,syntheticSpecimen)!==true)throw Error('Visible specimen within scan range required.');
      if(!current.scanned)append(who,'specimen.scanned',{provenance:syntheticSpecimen.provenance});
      return state(who);
    },
    attach(who,id){
      const current=state(who);
      if(!current.scanned||current.deferred)throw Error('Scan the accepted specimen first.');
      if(current.complete){if(current.photo.id!==id)throw Error('Assignment already has its durable photo.');return current;}
      const row=capture.get(id);
      if(!row||row.author_id!==who.captureAuthorId||row.room!==who.roomId||row.kind!=='photo'||row.created<current.discovered)throw Error('Own saved photo from this room and discovery required.');
      const path=resolve(capturesDirectory,row.asset);
      if(!path.startsWith(resolve(capturesDirectory)+sep))throw Error('Invalid capture reference.');
      const bytes=readFileSync(path);if(!bytes.length)throw Error('Saved image unavailable.');
      const sha256=createHash('sha256').update(bytes).digest('hex');
      const expected=JSON.parse(row.lens).sha256;
      if(expected&&expected!==sha256)throw Error('Saved image verification failed.');
      append(who,'survey.photo_associated',{captureId:row.id,sha256});
      return state(who);
    },
  };
}
