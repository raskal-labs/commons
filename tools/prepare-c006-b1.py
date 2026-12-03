#!/usr/bin/env python3
"""Read the pinned staged files as data and build the private inspection inputs."""

import argparse
import hashlib
import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CHECKSUMS = "ec4ad23bb62f534d6733cbd72695e206bbcf817426cc66394e69dc278fd2af36"
ASSETS = "commons/public/assets/genesis/"
INSTANCING = "EXT_mesh_gpu_instancing"


def digest(data):
    return hashlib.sha256(data).hexdigest()


def read_staging(path):
    index = (path / "STAGED-SHA256SUMS").read_bytes()
    if digest(index) != CHECKSUMS:
        raise ValueError("Unexpected staged checksum index")
    source = {}
    pins = {}
    for line in index.decode().splitlines():
        checksum, name = line.split("  ", 1)
        data = (path / name).read_bytes()
        if digest(data) != checksum:
            raise ValueError(f"Checksum mismatch: {name}")
        source[name] = data
        pins[name] = checksum
    return source, pins


def unpack_glb(data):
    magic, version, length, json_size, json_type = struct.unpack_from("<5I", data)
    if (magic, version, length, json_type) != (0x46546C67, 2, len(data), 0x4E4F534A):
        raise ValueError("Unexpected GLB header")
    start = 20 + json_size
    bin_size, bin_type = struct.unpack_from("<2I", data, start)
    binary = data[start + 8:]
    if bin_type != 0x004E4942 or bin_size != len(binary):
        raise ValueError("Unexpected GLB binary chunk")
    return json.loads(data[20:start]), binary


def pack_glb(document, binary):
    encoded = json.dumps(document, separators=(",", ":")).encode()
    encoded += b" " * (-len(encoded) % 4)
    return (struct.pack("<4s4I", b"glTF", 2, 28 + len(encoded) + len(binary),
                        len(encoded), 0x4E4F534A) + encoded
            + struct.pack("<2I", len(binary), 0x004E4942) + binary)


def float_vectors(document, binary, index, width):
    accessor = document["accessors"][index]
    view = document["bufferViews"][accessor["bufferView"]]
    if (accessor["componentType"] != 5126 or accessor["type"] != f"VEC{width}"
            or "sparse" in accessor or view["buffer"] != 0):
        raise ValueError("Unexpected instance accessor")
    start = view.get("byteOffset", 0) + accessor.get("byteOffset", 0)
    stride = view.get("byteStride", width * 4)
    return [struct.unpack_from(f"<{width}f", binary, start + i * stride)
            for i in range(accessor["count"])]


def describe_model(name, data, arcades):
    document, binary = unpack_glb(data)
    scenes = document["scenes"]
    ivy = name.startswith("hanging-ivy")
    garden = name.startswith("garden")
    meshes = []
    for index, node in enumerate(document["nodes"]):
        if "mesh" not in node:
            continue
        primitives = document["meshes"][node["mesh"]]["primitives"]
        positions = [document["accessors"][p["attributes"]["POSITION"]] for p in primitives]
        entry = {
            "nodeIndex": index,
            "sourceName": node["name"],
            "extras": node.get("extras", {}),
            "transform": {key: node[key] for key in ("matrix", "translation", "rotation", "scale")
                          if key in node},
            "bounds": {
                "min": [min(p["min"][axis] for p in positions) for axis in range(3)],
                "max": [max(p["max"][axis] for p in positions) for axis in range(3)],
            },
            "materials": [document["materials"][p["material"]].get("name") for p in primitives],
        }
        if garden or ivy:
            # Keep the original name in the manifest. Index keys avoid importer name mangling.
            node["name"] = f"SourceMesh{index}"
        entry["importName"] = node["name"]
        if INSTANCING in node.get("extensions", {}):
            attributes = node.pop("extensions")[INSTANCING]["attributes"]
            entry["instances"] = list(zip(*(
                float_vectors(document, binary, attributes[key], width)
                for key, width in (("TRANSLATION", 3), ("ROTATION", 4), ("SCALE", 3))
            ), strict=True))
        if ivy:
            pattern = next(i for i, scene in enumerate(scenes) if index in scene["nodes"])
            entry["sourceScene"] = scenes[pattern]["name"]
            entry["instances"] = []
            for slot, bay in enumerate(arcades[pattern::len(scenes)]):
                yaw = bay["yaw"] + slot % 2 * math.pi
                entry["instances"].append(([bay["x"], 0, bay["z"]],
                                           [0, math.sin(yaw / 2), 0, math.cos(yaw / 2)],
                                           [1, 1, 1]))
        meshes.append(entry)
    if garden:
        for key in ("extensionsRequired", "extensionsUsed"):
            document[key].remove(INSTANCING)
            if not document[key]:
                del document[key]
    if ivy:
        document["scenes"] = [{"name": "Arcade ivy meshes",
                               "nodes": [i for scene in scenes for i in scene["nodes"]]}]
        document["scene"] = 0
    result = pack_glb(document, binary) if garden or ivy else data
    return result, {
        "source": ASSETS + name,
        "sourceSha256": digest(data),
        "inspectionSha256": digest(result),
        "binaryChunkSha256": digest(binary),
        "sourceModelMetadata": [node["extras"] for node in document["nodes"]
                                if "mesh" not in node and "extras" in node],
        "meshes": meshes,
    }


def describe_seats(layout, henge):
    seats = []
    for seat, fit in zip(layout["seats"], henge["gardenFit"]["seats"], strict=True):
        x, z = seat["x"], seat["z"]
        if (x, z) != (fit["x"], fit["z"]):
            raise ValueError(f"Seat plan mismatch: {seat['id']}")
        radius = math.hypot(x, z)
        places = {}
        for side, offset in (("left", -.34), ("right", .34)):
            places[side] = [x + offset * z / radius, .5475, z - offset * x / radius]
        seats.append({"id": seat["id"], "center": [x, .5475, z], "yaw": fit["yaw"],
                      "places": places, "eyeHeight": 1.19, "markerRadius": .20})
    return seats


def build(staging):
    source, pins = read_staging(staging)
    layout = json.loads(source[ASSETS + "layout.json"])
    henge = json.loads(source[ASSETS + "henge-layout.json"])
    outputs, models = {}, {}
    for name in ("garden.glb", "garden-compact.glb", "stonehenge.glb", "moss-ground.glb",
                 "hanging-ivy.glb", "hanging-ivy-compact.glb"):
        outputs["assets/" + name], models[name] = describe_model(
            name, source[ASSETS + name], henge["gardenFit"]["arcades"])
    for name in ("limestone.webp", "meadow.webp", "evening.webp"):
        outputs["assets/" + name] = source[ASSETS + name]
    manifest = {
        "roomId": "genesis",
        "layoutId": "genesis.inner-court.20261202",
        "layoutIdOrigin": "Commons inspection identifier for the pinned source revision",
        "units": "metres",
        "up": "Y",
        "north": henge["north"],
        "origin": henge["origin"],
        "sourceAuthor": "Stephen’s December 2 Commons garden handover",
        "sourceCheckpoint": "Object Snapshot Recovery 1",
        "stagedChecksumIndexSha256": CHECKSUMS,
        "sourceSha256": pins,
        "layout": layout,
        "hengeLayout": henge,
        "seats": describe_seats(layout, henge),
        "landmarks": {
            "pool": {"center": [0, 0, 0], "replacesMappedStone": "80",
                     "waterRadius": 2.255, "waterY": .181, "waterSegments": 80},
            "spring": [0, 0, -2.69],
            "moss": {"step": .5, "extent": 36, "floor": -.012},
        },
        "mappingNotes": [
            "Use stoneId extras and GLB transforms for visible stones. Plan yaw can describe obstacles or shaped lintels.",
            "Seat IDs and places come from layout.json and bench.js. Base mesh batches use gardenFit seat order.",
            "Base court and path meshes do not carry semantic object IDs. Source names and node indexes identify their parts.",
            "Gate bearings come from henge-layout.json. The reserved south connection has no threshold mesh.",
        ],
        "runtime": {
            "source": "commons/public/garden/",
            "baseMaterialOverrides": {"limestoneRepeat": .98, "limestoneTintMultiplier": 1.4,
                                      "limestoneBumpScale": .028, "meadowRepeat": .072,
                                      "meadowTint": "#cdcfbd", "meadowBumpScale": .021,
                                      "silverEnvironmentIntensity": 2.95},
            "ringGarden": {"seed": 343003, "perStoneSeedStep": 1733, "sectors": 8,
                           "near": ["flowering-plants.glb", "flowering-plants-compact.glb"],
                           "distant": ["flowering-plants-distant.glb", "flowering-plants-distant-compact.glb"],
                           "distanceMetres": {"full": 21, "compact": 13}, "hysteresis": .1,
                           "inspection": "omitted procedural stone ivy and flower placements"},
            "walkTest": {"poolMargin": .18, "stoneHeightLimit": 1.8, "stoneMargin": .14,
                         "arcadePierOffset": 1.04, "arcadePierWidthDepth": .44,
                         "springHalfWidthDepth": [.53, .55],
                         "benchTangentRadialHalfExtents": [.86, .45],
                         "inspection": "source obstacles recorded, no movement or collision"},
            "bankSedge": "bank-sedge.glb is loaded but never added in the pinned room.js",
            "lanterns": "The runtime loops gardenFit.lanterns, which is empty in the pinned plan",
            "cutting": "Authored baseline. The hosted source adds a snapshot offset, disabled here.",
        },
        "models": models,
    }
    outputs["manifest.json"] = (json.dumps(manifest, indent=2, ensure_ascii=False) + "\n").encode()
    return outputs


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="compare outputs without writing")
    args = parser.parse_args()
    output = ROOT / "client/garden-inspection"
    for name, data in build(ROOT / ".garden-source-20261202").items():
        target = output / name
        if args.check:
            if target.read_bytes() != data:
                parser.exit(1, f"Generated output differs: {target}\n")
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)


if __name__ == "__main__":
    main()
