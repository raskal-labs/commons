#!/usr/bin/env python3
"""Offline staging and ordered operator plans. Never executes host/CT commands.

Only sanitized, supervisor-exported release bundles belong here. Private state is
handled by the supervisor at the fence, using the existing snapshot helper.
"""
import argparse
import hashlib
import ipaddress
import json
import os
from pathlib import Path
import re
import shutil
import tempfile

ROOT = Path(__file__).resolve().parents[2]
LIVE = 'd9c1c929ff77cd421ed6e8838a155636c1329ef2'
BASE = '0d6cb28e05059074cc448e6f93e7192ce3cef1fe'
HERE = Path(__file__).resolve().parent
REQUIRED = {'runtime/server/index.js', 'runtime/package.json',
            'runtime/node_modules/ws/package.json', 'web/index.html',
            'web/index.js', 'web/index.wasm', 'web/index.pck', 'art/garden-cover.png',
            'metadata/REVISION', 'metadata/SHA256SUMS'}
GATES = ['package_provenance', 'licenses_reviewed', 'resource_budget',
         'namespace_isolation', 'dns_tls', 'host_input_scoped', 'vaapi_h264_hevc',
         'audio', 'real_browser', 'route_auth_http_websocket',
         'pairing_identity_hashes', 'rollback_rehearsal', 'ct_shared_services_inventory']


def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


def inside(path):
    path = Path(path).resolve()
    if path == ROOT or not path.is_relative_to(ROOT):
        raise ValueError('All inputs and outputs must be inside the assigned workspace')
    return path


def inventory(root):
    result = {}
    for path in sorted(root.rglob('*')):
        if path.is_symlink() or not (path.is_dir() or path.is_file()):
            raise ValueError('Symlinks and special files are forbidden')
        if path.is_file():
            result[path.relative_to(root).as_posix()] = digest(path)
    return result


def load_bundle(bundle, pin):
    bundle = inside(bundle)
    manifest = bundle / 'release.json'
    # Validate the tree before opening the manifest (including directory symlinks).
    actual = inventory(bundle)
    if actual.get('release.json') != pin:
        raise ValueError('Supervisor manifest pin mismatch')
    data = json.loads(manifest.read_text())
    files = data['files']
    if data['release'] != LIVE or not REQUIRED.issubset(files):
        raise ValueError('Exact live release and required runtime/Web/art files required')
    if (bundle / 'metadata/REVISION').read_text().strip() != LIVE:
        raise ValueError('Original release revision does not match live pin')
    for name, checksum in files.items():
        parts = Path(name).parts
        if (not parts or parts[0] not in ('runtime', 'web', 'art', 'metadata') or
                '..' in parts or str(Path(name)) != name or '\\' in name or
                any(p.startswith('.') for p in parts) or
                re.search(r'(?i)(\.sqlite(?:-wal|-shm)?$|\.db$|\.pem$|\.key$|credentials|sunshine_state)', name) or
                not re.fullmatch('[a-f0-9]{64}', checksum)):
            raise ValueError('Unsafe/private bundle entry')
    if actual != {**files, 'release.json': pin}:
        raise ValueError('Bundle inventory/hash mismatch; extra files are forbidden')
    return bundle


def validate_identity(address, names):
    ip = ipaddress.IPv4Address(address)
    if ip not in ipaddress.IPv4Network('10.64.0.0/24') or ip.packed[-1] in (0, 1, 4, 202, 203, 214, 255):
        raise ValueError('Supervisor must reserve a distinct unused LAN streaming address')
    if not names or len(set(names)) != len(names):
        raise ValueError('Supply exact observed Sunshine virtual input names')
    for name in names:
        if not re.fullmatch(r'[A-Za-z0-9 ()_.-]{1,96}', name):
            raise ValueError('Input names must be literal, without udev wildcard/shell syntax')


def stage(bundle, destination, pin, address, names):
    validate_identity(address, names)
    bundle = load_bundle(bundle, pin)
    destination = inside(destination)
    if bundle == destination or bundle.is_relative_to(destination) or destination.is_relative_to(bundle):
        raise ValueError('Bundle and destination must be disjoint')
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='.host-return-', dir=destination.parent) as tmp:
        candidate = Path(tmp) / 'stage'
        candidate.mkdir(mode=0o700)
        shutil.copytree(bundle, candidate / 'release')
        load_bundle(candidate / 'release', pin)
        config = candidate / 'config'
        shutil.copytree(HERE / 'templates', config)
        # Template values contain no private configuration.
        for path in config.rglob('*'):
            if path.is_file():
                path.write_text(path.read_text().replace('@STREAM_IP@', address))
        rules = ['# Exact observed names AND kernel virtual-input ancestry; no physical input group.',
                 'KERNEL=="uinput", SUBSYSTEM=="misc", GROUP:="commons-stream-input", MODE:="0660", TAG-="uaccess"']
        rules += [f'SUBSYSTEM=="input", KERNEL=="event*", DEVPATH=="/devices/virtual/input/input*/event*", ATTRS{{name}}=="{name}", GROUP:="commons-stream-input", MODE:="0660", TAG-="uaccess"' for name in names]
        (config / '99-commons-stream.rules').write_text('\n'.join(rules) + '\n')
        (candidate / 'stage.json').write_text(json.dumps({
            'schema_version': 1, 'work_id': 'COM-host-return-20261210',
            'release': LIVE, 'source_base': BASE, 'manifest_sha256': pin,
            'stream_ip': address, 'input_names': names,
            'private_state_included': False}, indent=2) + '\n')
        expected = inventory(candidate)
        if destination.exists():
            if inventory(destination) != expected:
                raise ValueError('Existing stage differs; refusing overwrite')
        else:
            os.rename(candidate, destination)
    return {'status': 'Verified', 'scope': 'offline immutable stage',
            'stage_sha256': hashlib.sha256(json.dumps(expected, sort_keys=True).encode()).hexdigest(),
            'files': len(expected), 'release': LIVE}


def step(target, action, argv=None, verify=None):
    return {'target': target, 'action': action, 'argv': argv, 'verify_before_continuing': verify}


def plan(phase, evidence):
    """Evidence is an attestation, never a substitute for independent acceptance."""
    if evidence.get('release') != LIVE:
        raise ValueError('Plan must preserve exact live release')
    address = evidence['stream_ip']
    validate_identity(address, evidence['input_names'])
    if phase != 'prepare':
        if not re.fullmatch('[a-f0-9]{64}', evidence.get('stage_sha256', '')):
            raise ValueError('Missing independently checked stage hash')
        if any(evidence.get(key) is not True for key in GATES):
            raise ValueError('Missing supervisor acceptance gate(s)')
        for key in ('host_uid', 'host_gid', 'ct_mapped_uid', 'ct_mapped_gid'):
            if type(evidence.get(key)) is not int or evidence[key] < 1:
                raise ValueError('Actual host and mapped CT account IDs required')
    steps = []
    if phase == 'prepare':
        steps = [
            step('supervisor', 'Reserve stream_ip; resolve Atlas CODEX-01 and capability registry; inventory CT108 non-3D units, sockets, mounts, UID mappings and capture writers.'),
            step('GameCube', 'Review signed package origins, exact versions, SHA256 and licenses using packages.json. Simulate apt transaction; reject removals, upgrades to unrelated services, unexpected dependencies or excess RAM.'),
            step('GameCube', 'Install approved pinned packages only after review; create commons-live and commons-stream system users with locked passwords, separate private homes; commons-stream-input group only. No input, sudo or administrative group.'),
            step('GameCube', 'Install immutable stage release under /opt/commons-live/releases/' + LIVE + '; compare full release.json inventory. Never build from consolidated HEAD or use stale host pointer.'),
            step('GameCube', 'Install reviewed units/config/udev and additive firewall. Keep units stopped/disabled. Do not replace existing ruleset. Install stream namespace unit with supervisor-confirmed bridge parent.'),
            step('GameCube', 'Supervisor privately copies entire existing Sunshine config/pair state, keys/cert, apps, Chromium profile and exact art with services idle; preserve bytes and ownership privately. Never generate a new identity. Update only apps artwork/launch paths as needed.'),
            step('GameCube', 'Use disposable state and DIFFERENT ports for rehearsal. Isolate duplicate pairing identity from clients; no production DB mount or production Caddy route. Verify namespace-only TV egress, DNS/TLS, input, audio and hardware encoders.'),
            step('CT102', 'Prepare full Caddy config from current sanitized source; change world upstreams to 10.64.0.4:43124 and Sunshine upstream to ' + address + ':47990. TV matcher only reserved /32 AND /tv/* on internal LAN hostname; retain public Authelia. Validate full config without reload.'),
            step('supervisor', 'Complete all acceptance gates; preserve original edge/env/units/ownership/namespace/firewall and release pointers privately for rollback. Physical Moonlight acceptance remains pending unless actually exercised.')]
    else:
        source, destination = ('CT108', 'GameCube') if phase == 'cutover' else ('GameCube', 'CT108')
        uid = evidence['host_uid' if phase == 'cutover' else 'ct_mapped_uid']
        gid = evidence['host_gid' if phase == 'cutover' else 'ct_mapped_gid']
        steps = [
            step('supervisor', 'Begin maintenance on both origins; fence new TV/browser sessions and confirm stream idle. No automatic retries; any failed step stops the plan.'),
            step(source, 'Stop display before state copy; close Chromium/PipeWire/Sunshine. Disable source world writer and display autostart without disabling CT108.', ['systemctl', 'disable', '--now', 'commons-display.service', 'commons-live.service']),
            step('GameCube + CT108', 'Fence both world writers including legacy commons.service and any manual/rehearsal writer; disable/mask source writer for reboot safety. Verify source/destination MainPID=0, inactive and no process has production SQLite/captures open. Stop on failed fence; never start fallback automatically.'),
            step('GameCube', 'Snapshot CURRENT state and captures to a NEW private checkpoint with existing live-snapshot.sh after actual CT and host fences. Check SQLite integrity, foreign keys, all file hashes, table counts/IDs and audit watermark. Independently restore/verify in a private disposable directory. Never use December 10 archive as current rollback data.'),
            step(source + ' → ' + destination, 'While both displays are stopped, synchronize latest whole private Sunshine state and Chromium profile; verify cert/key/pair hashes privately against current source. Do not copy an old identity over a newer pairing. No credentials in plan or receipt.'),
            step('GameCube', 'Preserve /bank/commons/live in place: mapped mount already shares this state. Record ownership of each path privately, reject symlinks/special files and chown ONLY this verified tree to destination account. Do not restore historical DB or discard WAL.', ['chown', '-R', f'{uid}:{gid}', '/bank/commons/live']),
            step(destination, 'Select exact live release, destination env/bind and protected state mapping. Host uses /bank/commons/live directly. CT uses existing bind mount. Verify current state hash/integrity before start and confirm other writer is masked.'),
            step(destination, 'Supervisor unmasks only destination writer and starts world.', ['systemctl', 'start', 'commons-live.service'], 'Origin rejects direct clients; Caddy key + resident required. Validate DB/schema/audit continuity; if failure, keep other writer fenced.'),
            step('CT102', 'Validate and reload reviewed full destination edge config. ' + ('Use scoped namespace TV matcher and host world upstream.' if phase == 'cutover' else 'Restore original CT108 upstreams and CT108-only TV matcher; retain CURRENT data.'), verify='Both TLS names, all resident subjects, outsider/header spoof denial, /tv session requirement and good/bad-origin WebSockets.'),
            step(destination, 'Start destination display only after routes, DNS, private identity and firewall pass.', ['systemctl', 'start', 'commons-display.service']),
            step('supervisor', 'Accept real browser/video/audio/input plus physical paired Moonlight if available; record actual device and codecs. Confirm exactly one writer, CT shared services unchanged, restart/reboot fencing, new checkpoint and evidence. Keep fallback and recovery files.'),
        ]
        if phase == 'cutover':
            steps.append(step('supervisor', 'Only after host input acceptance, review obsolete CT gamepad hotplug helpers/rules by exact recorded paths. Disable obsolete hooks separately and retain originals; no deletion by this tooling. Retain CT108 for inventoried non-3D services; no Matrix.'))
    return {'schema_version': 1, 'mode': 'operator-plan-only', 'phase': phase,
            'release': LIVE, 'automatic_execution': False,
            'physical_moonlight': 'Unknown; supervisor acceptance required', 'steps': steps}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    p = sub.add_parser('stage')
    p.add_argument('--bundle', required=True)
    p.add_argument('--destination', required=True)
    p.add_argument('--manifest-sha256', required=True)
    p.add_argument('--stream-ip', required=True)
    p.add_argument('--input-name', action='append', required=True)
    p = sub.add_parser('plan')
    p.add_argument('phase', choices=['prepare', 'cutover', 'rollback'])
    p.add_argument('--evidence', required=True)
    args = parser.parse_args()
    try:
        if args.command == 'stage':
            result = stage(args.bundle, args.destination, args.manifest_sha256, args.stream_ip, args.input_name)
        else:
            result = plan(args.phase, json.loads(inside(args.evidence).read_text()))
        print(json.dumps(result, indent=2))
    except (ValueError, KeyError, OSError) as error:
        parser.exit(2, f'Refused: {error}\n')


if __name__ == '__main__':
    main()
