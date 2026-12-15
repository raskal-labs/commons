# Pre-Forgejo reconciliation — December 15

James requires branch reconciliation before changing Commons' Git origin to Forgejo. No remote switch, push, branch deletion or production rollout until the gate passes.

- Core `d5eb515`, native `309f738`, standalone Scouter `13f433a` are committed and incorporated at integration `8f5f1de`. Standalone Scouter source was extracted to `/lab/scouter-os` (exact root commit `94e5eda`) and removed from the integration tree; history is retained for recovery. It is not activated in Commons.
- Superseded integrated Scouter `ba196fa` is committed but not merged into active runtime, per owner decision to suspend Scouter and develop it independently. Review any unique changes for appropriate extraction or archive. Do not undo the Core suspension.
- Historical remote-only diverged branches and the Dec 14 private archive require per-branch classification, unique change review, and verified retention; do not blindly merge conflicting art/transport/obsolete designs or publish the private side study. Already-merged refs need no content merge.
- Native suite on integrated source: 24/24 independently passed. Full npm regression hit a 20-second tool timeout (63 pass, 0 assertion failures, 1 cancelled world test, 1 skipped); rerun to completion before main promotion. Production untouched.
- Before Forgejo: finish regression and source review, reconcile outstanding historical branches, preserve verified recoverable refs and evidence, advance main only after acceptance, and verify target repository visibility/access, history and refs before changing origin. Keep existing GitHub remote recoverable until migration verification.
