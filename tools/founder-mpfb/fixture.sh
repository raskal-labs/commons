#!/bin/sh
# Read-only source copy + disposable import/cache. Never starts Commons server.
set -eu
cd "$(dirname "$0")/../.."
export XDG_DATA_HOME="$PWD/.private-mpfb/xdg/data"
export XDG_CONFIG_HOME="$PWD/.private-mpfb/xdg/config"
export XDG_CACHE_HOME="$PWD/.private-mpfb/xdg/cache"
export OMP_NUM_THREADS=2
python3 - <<'PY'
from pathlib import Path
import shutil
base=Path('.private-mpfb');fixture=base/'fixture'
shutil.copytree('client',fixture,ignore=shutil.ignore_patterns('.godot'),dirs_exist_ok=True)
(fixture/'mpfb').mkdir(exist_ok=True)
for name in ('flight-pilot.glb','bridge-officer.glb'):
 shutil.copyfile(base/'output'/name,fixture/'mpfb'/name)
shutil.copyfile('tools/founder-mpfb/validate.gd',fixture/'mpfb/validate.gd')
PY
/var/tmp/commons-build.4xrN1C/godot --headless --path .private-mpfb/fixture --editor --import --quit
/var/tmp/commons-build.4xrN1C/godot --headless --path .private-mpfb/fixture --script mpfb/validate.gd
