#!/usr/bin/env python3
"""GameCube operator rollback for this TV release; no database restoration.

Default is read-only planning. --apply requires idle Sunshine and fences the
canonical writer, preserves current DB/media, then restores only release/config
pointers. The TV release makes no schema migration. Never reopen the retired
host writer. Before any future schema change, replace this bounded procedure.
"""
import argparse
from pathlib import Path
import shutil
import subprocess
import tarfile
import tempfile

parser = argparse.ArgumentParser()
parser.add_argument('backup', type=Path)
parser.add_argument('--apply', action='store_true')
args = parser.parse_args()
backup = args.backup.resolve()

def ct(*command, **kwargs):
    return subprocess.run(['pct', 'exec', '108', '--', *command], check=True, **kwargs)

prior = (backup / 'prior-release').read_text().strip()
if not prior.startswith('/opt/commons-live/releases/') or '..' in prior:
    raise SystemExit('Invalid prior release')
for name in ['commons.caddy.before', 'commons-live.env.before', 'sunshine-before.tar']:
    if not (backup / name).is_file():
        raise SystemExit('Incomplete rollback point')
print('Rollback target:', prior)
print('Retain current database and captures; restore prior release, env, Caddy and apps metadata only.')
if not args.apply:
    raise SystemExit(0)
state = subprocess.check_output(['pct', 'exec', '108', '--', 'ss', '-tnp'], text=True)
if any(':' + port in state for port in ['47984', '47989', '48010']):
    raise SystemExit('Active stream; rollback deferred')
if subprocess.run(['pct', 'exec', '108', '--', 'pgrep', '-x', 'chromium'], stdout=subprocess.DEVNULL).returncode == 0:
    raise SystemExit('Active browser; rollback deferred')
# Validate prior full edge config before changing service pointers.
route = Path('/bank/caddy/config/Caddyfile.d/commons.caddy')
current_route = route.read_bytes()
try:
    shutil.copyfile(backup / 'commons.caddy.before', route)
    with (backup / 'rollback-validation.log').open('w') as log:
        subprocess.run(['pct', 'exec', '102', '--', 'caddy', 'validate', '--config', '/etc/caddy/Caddyfile', '--adapter', 'caddyfile'], check=True, stdout=log, stderr=subprocess.STDOUT)
finally:
    route.write_bytes(current_route)
ct('systemctl', 'stop', 'commons-live')
assert subprocess.check_output(['pct', 'exec', '108', '--', 'systemctl', 'show', 'commons-live', '-p', 'MainPID', '--value'], text=True).strip() == '0'
# Reuse the exact snapshot helper; actual CT writer is independently fenced above.
snapshot = backup / 'pre-rollback-state'
try:
    subprocess.run(['sh', str(backup / 'live-snapshot.sh'), 'commons-live.service', '/bank/commons/live/commons.sqlite', str(snapshot)], check=True)
except subprocess.CalledProcessError:
    ct('systemctl', 'start', 'commons-live')
    raise
ct('ln', '-sfn', prior, '/opt/commons-live/current')
subprocess.run(['pct', 'push', '108', str(backup / 'commons-live.env.before'), '/etc/commons-live.env', '--perms', '0600'], check=True)
with tarfile.open(backup / 'sunshine-before.tar') as archive, tempfile.TemporaryDirectory(prefix='commons-rollback-apps-', dir='/tmp') as scratch:
    # Read just this fixed metadata member; never restore Sunshine credentials.
    content = archive.extractfile('sunshine/apps.json').read()
    apps = Path(scratch) / 'apps.json'
    apps.write_bytes(content)
    subprocess.run(['pct', 'push', '108', str(apps), '/home/commons-stream/.config/sunshine/apps.json', '--perms', '0644'], check=True)
ct('chown', 'commons-stream:commons-stream', '/home/commons-stream/.config/sunshine/apps.json')
ct('systemctl', 'start', 'commons-live')
shutil.copyfile(backup / 'commons.caddy.before', route)
with (backup / 'rollback-reload.log').open('w') as log:
    subprocess.run(['pct', 'exec', '102', '--', 'caddy', 'reload', '--config', '/etc/caddy/Caddyfile', '--adapter', 'caddyfile'], check=True, stdout=log, stderr=subprocess.STDOUT)
ct('systemctl', 'restart', 'commons-display')
ct('systemctl', 'is-active', 'commons-live', 'commons-display')
print('Prior pointers restored. Recheck both TLS/auth origins before declaring rollback verified.')
