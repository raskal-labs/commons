import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import {
  checkpointError, createCheckpoint, recoverCheckpoint, verifyCheckpoint,
} from './checkpoint.js';

function summary({ manifest, manifestSha256 }) {
  return {
    id: manifest.spec.id,
    manifestSha256,
    consistency: manifest.consistency,
    schema: manifest.schema,
    stream: { watermark: manifest.stream.watermark },
    coverage: manifest.coverage,
    fileCount: manifest.files.length,
  };
}

async function run([action, ...args]) {
  if (action === 'capture' && args.length === 5 && args[0] === '--offline') {
    const [, database, assetRoot, destination, specification] = args;
    return summary(await createCheckpoint({
      database, assetRoot, destination, offline: true,
      spec: JSON.parse(readFileSync(specification, 'utf8')),
    }));
  }
  if (action === 'verify' && args.length === 2) return summary(await verifyCheckpoint(...args));
  if (action === 'recover' && args.length === 3) return summary(await recoverCheckpoint(...args));
  if (action === 'compare' && args.length === 4) {
    const [left, right] = await Promise.all([
      verifyCheckpoint(...args.slice(0, 2)), verifyCheckpoint(...args.slice(2)),
    ]);
    const equal = part => isDeepStrictEqual(left.manifest[part], right.manifest[part]);
    return {
      identicalSeal: left.manifestSha256 === right.manifestSha256,
      sameScope: isDeepStrictEqual(left.manifest.spec.scope, right.manifest.spec.scope),
      sameEventPrefix: equal('stream'),
      sameMaterializedState: equal('state'),
      sameAuthoredPins: isDeepStrictEqual(left.manifest.spec.room, right.manifest.spec.room),
    };
  }
  throw new Error('Usage');
}

try {
  console.log(JSON.stringify(await run(process.argv.slice(2)), null, 2));
} catch (error) {
  if (error.message === 'Usage') {
    console.error('Usage: checkpoint-cli.js capture --offline DB TRACKED_ROOT DEST SPEC_JSON | verify CHECKPOINT SHA256 | recover CHECKPOINT SHA256 DEST | compare LEFT SHA256 RIGHT SHA256');
  } else {
    console.error(checkpointError(error));
  }
  process.exitCode = 1;
}
