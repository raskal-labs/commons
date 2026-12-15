# December 10 Commons source handoff

The handoff adds independent study sources for review against Commons main at `0d6cb28`. The Founding Hall application and shared host keep their own server, identity and release process.

| Review source | Editable code and tests | Original private checkpoint |
| --- | --- | --- |
| Skye’s Room and Resonatorium | [Room scenes, preview and seat modules](../../../studies/skye/resonatorium/) | [Room Assembly Source 12](https://chatgpt.com/library?file_id=libfile_66f7a72b8c748191b39c7b0082474833&account_id=personal) |
| Commons Intercom | [Manual relay prototype and compose tests](../../../studies/skye/intercom/) | [Intercom v0.2](https://chatgpt.com/library?file_id=libfile_7d5819359a0c819195add8d48295929b&account_id=personal) |
| Genesis Garden desktop | [Forward+ sources and QA](../../../studies/skye/garden-desktop/) | [Gate Clearance 1](https://chatgpt.com/library?file_id=libfile_c5b0844b12788191acc31fe37b38ce20&account_id=personal) |
| Genesis Garden server preflight | [Hash and response checks](../../../studies/skye/garden-preflight/) | [Server Preflight 1](https://chatgpt.com/library?file_id=libfile_fb6cbf3c70108191b83d86718f6bf079&account_id=personal) |

The desktop Garden requires the exact assets, UID cache and Compatibility PCK supplied by Gate Clearance 1. Its PCK is the Compatibility scene already covered by the [Genesis integration receipt](20261205-COM-genesis-integration.md). Use the original [Server Export 1](https://chatgpt.com/library?file_id=libfile_8dd78757661081919af33d6487a04b0e&account_id=personal) ZIP with the preflight. Screenshots and raw evidence stay with their original archives. The Genesis 0.2 A/B proof retains its separate checkpoint.

Preflight for this handoff reused the verified prototypes, Godot PackedScene instances and Node's built-in test runner. No application dependencies are added. The branch does not wire shared seating, activate an AI participant or replace the host's authenticated chat. The editable Godot Resonatorium scene combines the visual room, collision and 12 seat anchors and can be validated with `godot --headless --path studies/skye/resonatorium/godot --script res://verify_resonatorium_room.gd`.

Run `bash studies/skye/verify.sh` to check the byte-for-byte web rebuild, navigation, sightlines, reservations, local socket reconnect, draft retention and Python syntax. Local Godot assembly and browser-script simulation are separate from physical device and production acceptance.
