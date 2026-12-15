# Genesis Garden preview

This review serves the current Genesis Garden walkthrough alongside the Founding Hall. The preview uses the Three.js standalone from the Object Snapshot Recovery 1 checkpoint and runs in single-player mode. The Founding Hall continues to serve from its existing web root. Shared presence, seating and persistence across the two engines require their own integration.

## Stage the preview

Download `Commons-Object-Snapshot-Recovery-1-source.zip` through the private Commons handoff. On a Linux review host, run:

```sh
sh deploy/install-garden.sh /path/to/Commons-Object-Snapshot-Recovery-1-source.zip /path/to/review-web-root
```

The destination defaults to the repository's `public/` directory. To preview with an alternate web root, set `COMMONS_WEB_ROOT` to the same path when starting the existing Commons server. The installer requires `unzip` and the GNU coreutils `sha256sum`, `mktemp` and `mv`. It verifies both the source archive and the bundled page, then atomically replaces the garden page.

Open `/garden/index.html` under the same private review origin. The explicit filename matches the existing static server. At `/`, the Founding Hall continues to use its existing export. Use Places to inspect the court plan, flowering stones, moss banks and two sides of each paired bench. Use a copy of the review export when staging over a previous garden preview so that the prior file is available for rollback.

## Review checks

Verified the installed page byte for byte, rejected a damaged archive, and checked both the hall fixture and garden responses through the current Node server on loopback. The Garden's live WebGL rendering and mobile interaction still need a review-host check.
