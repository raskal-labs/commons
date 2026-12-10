"""Bring the desktop project to the same koi scene revision as the server export."""
import argparse
from hashlib import sha256
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

SERVER_SHA = "d02bde04df39b5daa8bdcd31ba870fe7e82f1cce309cac77a5abe20ff1ed8f57"
SCENE_SHA = "cc6fb754a5fcd520c69ca3a06757b3a01ced55fab0908d38be2d3dcd1ec1712b"
PREFIX = "desktop/Genesis-Garden-Forward-Plus/"


def verify_sha(path, expected):
    with path.open("rb") as stream:
        if sha256(stream.read()).hexdigest() != expected:
            raise ValueError(f"Unexpected SHA-256 for {path}")


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("server_export", type=Path)
parser.add_argument("destination", type=Path)
args = parser.parse_args()
verify_sha(args.server_export, SERVER_SHA)
args.destination.mkdir(parents=True, exist_ok=False)
with ZipFile(args.server_export) as archive:
    for item in archive.infolist():
        if item.is_dir() or not item.filename.startswith(PREFIX):
            continue
        name = PurePosixPath(item.filename.removeprefix(PREFIX))
        if name.is_absolute() or ".." in name.parts:
            raise ValueError(f"Unexpected archive path: {name}")
        if name.as_posix() == "summer-evening.pck":
            continue
        destination = args.destination.joinpath(*name.parts)
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(archive.read(item))
    mounted_pack = args.destination / "summer-evening.pck"
    mounted_pack.write_bytes(archive.read("public/garden/index.pck"))
verify_sha(mounted_pack, SCENE_SHA)
print(f"Desktop scene pack {SCENE_SHA}")
