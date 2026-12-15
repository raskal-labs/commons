import { openObjectSnapshotStore } from '../object-snapshot-store.mjs';

const [database, fixture, gate] = process.argv.slice(2);
if (!database || !fixture || !gate) throw new Error('worker arguments');

const config = JSON.parse(Buffer.from(fixture, 'base64url').toString('utf8'));
while (true) {
  try {
    const ready = await import('node:fs').then(({ readFileSync }) => readFileSync(gate, 'utf8'));
    if (ready === 'go') break;
  } catch {}
  await new Promise(resolve => setTimeout(resolve, 2));
}

try {
  const store = openObjectSnapshotStore({ database, ...config });
  process.stdout.write(JSON.stringify({
    ok: true,
    bootstrapped: store.bootstrapped,
    authoredSha256: store.authoredSha256,
    objects: store.objects,
  }));
  store.close();
} catch (error) {
  process.stdout.write(JSON.stringify({ ok: false, name: error.name, message: error.message }));
  process.exitCode = 2;
}
