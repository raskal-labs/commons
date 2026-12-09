#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
export BLENDER_USER_RESOURCES="$PWD/.private-mpfb/profile/blender"
export BLENDER_USER_CONFIG="$PWD/.private-mpfb/profile/blender/config"
python3 tools/founder-mpfb/prepare.py
export XDG_CACHE_HOME="$PWD/.private-mpfb/profile/cache"
export XDG_CONFIG_HOME="$PWD/.private-mpfb/profile/blender/config"
export XDG_DATA_HOME="$PWD/.private-mpfb/profile/blender/data"
export OMP_NUM_THREADS=2
export OPENBLAS_NUM_THREADS=2
exec /usr/bin/blender -b -t 2 --factory-startup --offline-mode --python-exit-code 1 --python tools/founder-mpfb/author.py -- "$@"
