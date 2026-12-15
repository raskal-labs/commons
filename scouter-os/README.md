# Scouter OS — staged 1.0.0

**In Progress** for supervisor acceptance, ATLAS-CODEX-01 / COM-scouter-os-module-20261215. Self-contained Godot project and copyable `addons/scouter_os/`. No service, Commons project, autoload, account, persistent game data or network dependency in the addon. Godot **4.7.2.stable.official.ed1daf0bf**, Compatibility renderer, matching nonthreaded Web release template. Other Godot versions are **Unknown**.

Run from this directory with the pinned Godot binary:

```sh
/lab/commons-toolchain/bin/godot --path .
/lab/commons-toolchain/bin/godot --path . -- --host=lab
```

Use a private writable XDG data/config/cache directory when running in a restricted review environment; never let a project write user data into the shared toolchain. [Tests and receipt](docs/RECEIPT.md) give exact review commands.

Field host has six optional app definitions, two nested menu groups, mineral targets, scan and navigation. Lab host has three apps with different stable IDs, a replacement Notes factory, machine targets, an archive, alternate lock input, and no scan/navigation/camera/communications capabilities. `H` replaces the runtime against the other configuration; the two startup commands also create distinct synthetic geometry. `TAB` opens the icon rail, `L` (Field) / `F` (Lab) toggles augmented lock, `S` scans where supported, `ESC` cancels, arrows look, `P` changes aspect, `T` suppresses augmentation, `N` toggles a separate host-native lock flag, `C` writes a clean synthetic PNG to local `user://`. Mouse/touch buttons invoke the same semantic commands. Physical controls and pixels remain **Unknown**.

The demo's coloured primitives, discoveries, equipment records and messages are synthetic. Original pinned Scouter/Visor/generic GLBs remain in `demo/equipment` for identity/animation inspection; no model is silently substituted. Those wearables are outside the addon. `T` displays the original device separately without projecting augmented UI; this is not an avatar/socket fit scene.

[Public API](docs/API.md) · [Design and remaining work](docs/DESIGN.md) · [Reuse/provenance](docs/PREFLIGHT.md) · [Receipt](docs/RECEIPT.md). Supervisor creates the separate canonical repository and releases only after independent acceptance. No release or production compatibility claim is made by the staged version string.
