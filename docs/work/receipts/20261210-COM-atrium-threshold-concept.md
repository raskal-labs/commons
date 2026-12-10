# COM Atrium threshold concept receipt

Date: 2026-12-10  
Status: Proposed; branch Verified, pull-request CI pending  
Scope: isolated architectural approval study

## Preflight

- Latest private journal reviewed through Entry 128.
- Commons main remains `0d6cb28e05059074cc448e6f93e7192ce3cef1fe`.
- PR #3 and PR #4 are independently open; neither contains an Atrium threshold.
- Repository PR search returned no Atrium work. This concept uses separate paths and will use a
  separate branch.
- Existing Godot direction is reused. No dependency, outside model, texture, sound or paid asset.

## Proposal boundary

Living Threshold A tests circulation and modular massing only: paired stone/silver piers, an open
canopy, twin water rills, loose planting pockets, pavers and an off-axis Guidestone bay. It does not
select final materials, plant species, inscriptions, symbolism, Atrium interior architecture or room
lighting. It is not connected to the runtime.

## Verification

Godot 4.7.2 imported the project and passed the modular verifier ten consecutive times. The checks
cover the 5.4 m central opening, required groups, anchor relocation, Guidestone path clearance and a
second independently transformed instance. Blender 4.3.2 generated a 1280 × 720 concept proof and
editable `.blend` source from the same stated dimensions. Exact hashes and limitations are retained
in `studies/skye/atrium-threshold/results-20261210.txt`.

The local Godot runner was headless with a dummy framebuffer, so it did not produce a graphical
Godot screenshot. The Blender proof is presentation evidence, not a claim of Godot pixel parity or
photoreal final art.

Branch run `48577701568` passed on commit `cf06d5fa646a72eae0a55edeabc2305a227dbf05`.
The workflow installed locked dependencies, passed the Commons repository suite, downloaded the
official Godot 4.7.2 Linux binary with its release SHA-256 pin, and passed the modular threshold
verifier. Pull-request CI remains pending.

## Decision gate

Steve may approve the general threshold language, request revision, or reject it without affecting
existing rooms. Final modular GLB/PBR production begins only after that decision.
