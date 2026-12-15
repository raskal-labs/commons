// Offline dual export from one immutable staging snapshot. No installs or downloads.
import { execFileSync } from 'node:child_process';
import { closeSync, cpSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { releaseId, sealManifest, sha256 } from './release.mjs';

const repository = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const [output, release, signingKey] = process.argv.slice(2);
if (!output || !releaseId(release) || !signingKey) throw Error('Usage: node deploy/native/build.mjs NEW_OUTPUT RELEASE PRIVATE_SIGNING_KEY');
const root = resolve(output);
if (existsSync(root)) throw Error('Use a new output directory. Preserve previous releases.');
const godot = '/lab/commons-toolchain/bin/godot';
const templates = '/lab/commons-toolchain/xdg-data/godot/export_templates/4.7.2.stable';
const expected = {
  engine: '8d106cbe6144c2dc7e881d61d2429c1a8a76e6b22ef48bd5e48dcf934953f71e',
  linux: 'd9f79ab89b5ae369aeed11c6052d402e8218cd503bf85b4a235f9c30c46a7c63',
  web: 'd3ee2f08cef0cf3cf6678a6355a92a8db48ccdd35cbd2e8bfd5f0e8a0b4032a0',
};
for (const [file, digest] of [[godot, expected.engine], [templates + '/linux_release.x86_64', expected.linux], [templates + '/web_nothreads_release.zip', expected.web]]) {
  if (sha256(readFileSync(file)) !== digest) throw Error('Toolchain pin mismatch: ' + file);
}
mkdirSync(root, { recursive: true });
function capture(program, args, path, options = {}) {
  const fd = openSync(path, 'wx');
  try { execFileSync(program, args, { ...options, stdio: ['ignore', fd, fd] }); }
  finally { closeSync(fd); }
  return readFileSync(path, 'utf8');
}
if (capture(godot, ['--version'], resolve(root, 'engine-version.log')).trim() !== '4.7.2.stable.official.ed1daf0bf') throw Error('Godot version mismatch.');
const stage = resolve(root, 'source');
mkdirSync(stage);
for (const path of ['client', 'server', 'package.json', 'package-lock.json', 'assets/tv', 'tools/export-engine-notices.gd', 'deploy/native', 'deploy/commons-live.service', 'deploy/build-web.sh', 'deploy/patch-web-loader.mjs']) {
  cpSync(resolve(repository, path), resolve(stage, path), { recursive: true, filter: source => !source.includes('/.godot') && !source.endsWith('.DS_Store') });
}
// Build ID belongs to the source snapshot used by both exports, never injected afterward.
writeFileSync(resolve(stage, 'client/native/release.gd'), `extends RefCounted\n\nconst PROTOCOL := 1\nconst BUILD := ${JSON.stringify(release)}\n`);
// Build processes need no user log; the shared template XDG root is read-only.
writeFileSync(resolve(stage, 'client/override.cfg'), '[debug]\nfile_logging/enable_file_logging=false\n');
capture(godot, ['--headless', '--log-file', resolve(root, 'notices-engine.log'), '--path', resolve(stage, 'client'),
  '--script', resolve(stage, 'tools/export-engine-notices.gd'), '--', resolve(stage, 'client/native/engine-notices.txt')], resolve(root, 'notices.log'),
  { env: { ...process.env, XDG_DATA_HOME: '/lab/commons-toolchain/xdg-data', XDG_CONFIG_HOME: resolve(root, 'config') } });
// Both exports use the same accepted runtime resources and exclusions as Web.
function filesBelow(directory) {
  return readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en')).flatMap(entry => {
    const path = resolve(directory, entry.name);
    if (entry.isSymbolicLink()) throw Error('Source links require explicit provenance: ' + path);
    return entry.isDirectory() ? filesBelow(path) : [path];
  });
}
const sourceFiles = Object.fromEntries(filesBelow(stage).map(path => [relative(stage, path), sha256(readFileSync(path))]));
const sourceTree = sha256(JSON.stringify(sourceFiles));
writeFileSync(resolve(root, 'source-files.json'), JSON.stringify(sourceFiles, null, 2) + '\n');
const releaseRoot = resolve(root, release);
mkdirSync(resolve(releaseRoot, 'linux'), { recursive: true }); mkdirSync(resolve(releaseRoot, 'web'));
const env = { ...process.env, TMPDIR: '/tmp', XDG_DATA_HOME: '/lab/commons-toolchain/xdg-data', XDG_CONFIG_HOME: resolve(root, 'config'),
  PATH: '/lab/commons-toolchain/bin:' + process.env.PATH };
function run(program, args, log) {
  const output = capture(program, args, resolve(root, log), { cwd: stage, env });
  // This offline runner denies the editor's optional debugger/file-server sockets.
  // Record those exact failures; every other engine error remains a build failure.
  const withoutOptionalSockets = output.replaceAll(/ERROR: Condition "_sock == -1" is true\. Returning: FAILED\r?\n   at: _inet_open \(drivers\/unix\/net_socket_unix\.cpp:288\)\r?\nERROR: Condition "err != OK" is true\. Returning: ERR_CANT_CREATE\r?\n   at: listen \(core\/io\/tcp_server\.cpp:56\)/g, '');
  if (/SCRIPT ERROR|Parse Error|ERROR:/.test(withoutOptionalSockets)) {
    throw Error('Inspect Godot errors in ' + log);
  }
}
run(godot, ['--headless', '--log-file', resolve(root, 'import-engine.log'), '--editor', '--path', resolve(stage, 'client'), '--import'], 'import.log');
run(godot, ['--headless', '--log-file', resolve(root, 'linux-engine.log'), '--path', resolve(stage, 'client'), '--export-release', 'Linux', resolve(releaseRoot, 'linux/commons.x86_64')], 'linux.log');
run('sh', [resolve(stage, 'deploy/build-web.sh'), resolve(releaseRoot, 'web')], 'web.log');
const files = Object.fromEntries(filesBelow(releaseRoot).map(path => {
  const bytes = readFileSync(path); return [relative(releaseRoot, path), { size: bytes.length, sha256: sha256(bytes) }];
}));
const manifest = { schema: 1, release, source: capture('git', ['rev-parse', 'HEAD'], resolve(root, 'source-revision.log'), { cwd: repository }).trim(),
  sourceTree, protocol: 1, engine: '4.7.2.stable.official.ed1daf0bf', toolchain: expected,
  assetManifest: sha256(readFileSync(resolve(stage, 'client/genesis-release/source-SHA256SUMS.txt'))), files };
writeFileSync(resolve(releaseRoot, 'manifest.json'), JSON.stringify(sealManifest(manifest, readFileSync(signingKey)), null, 2) + '\n');
// Minimal GameCube runtime candidate, following the existing package-review
// layout. Only the supervisor may select/apply it to the authoritative service.
const runtime = resolve(releaseRoot, 'runtime'); mkdirSync(runtime);
function copyRuntime(path) {
  const target = resolve(runtime, path); mkdirSync(dirname(target), { recursive: true });
  cpSync(resolve(stage, path), target);
}
for (const name of readdirSync(resolve(stage, 'server'))) if (name.endsWith('.js') && !name.endsWith('.test.js')) copyRuntime('server/' + name);
for (const path of ['package.json', 'package-lock.json', 'deploy/native/release.mjs', 'client/assets/avatars/catalog.json',
  'client/garden/assets/layout.json', 'client/garden/assets/henge-layout.json', 'client/garden-fixture/garden-ground.json', 'client/genesis-release/navigation-v1.json']) copyRuntime(path);
mkdirSync(resolve(runtime, 'client/garden-inspection'), { recursive: true });
const { seats } = JSON.parse(readFileSync(resolve(stage, 'client/garden-inspection/manifest.json')));
writeFileSync(resolve(runtime, 'client/garden-inspection/manifest.json'), JSON.stringify({ seats }) + '\n');
const dependency = '/lab/commons-toolchain/node_modules/ws';
if (JSON.parse(readFileSync(dependency + '/package.json')).version !== '8.23.1' ||
    JSON.parse(readFileSync(resolve(stage, 'package-lock.json'))).packages['node_modules/ws'].version !== '8.23.1') throw Error('Approved ws pin mismatch.');
mkdirSync(resolve(runtime, 'node_modules')); cpSync(dependency, resolve(runtime, 'node_modules/ws'), { recursive: true });
const runtimeFiles = Object.fromEntries(filesBelow(runtime).map(path => [relative(runtime, path), sha256(readFileSync(path))]));
writeFileSync(resolve(releaseRoot, 'server-candidate.json'), JSON.stringify({ status: 'Proposed', source: manifest.source, sourceTree, protocol: 1, ws: '8.23.1', files: runtimeFiles }, null, 2) + '\n');
writeFileSync(resolve(root, 'SHA256SUMS'), filesBelow(releaseRoot).map(path => sha256(readFileSync(path)) + '  ' + relative(root, path)).join('\n') + '\n');
console.log(JSON.stringify({ release, sourceTree, root: releaseRoot, evidence: 'candidate; uncommitted source snapshot; operator template provenance and independent acceptance required' }));
