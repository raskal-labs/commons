# Design decisions

| Topic | Status | Working position |
|---|---|---|
| Scope and tone | Verified | James chose **One stone, one step** as the project’s guiding phrase. Commons should remain a place for the two residents to relax and make small changes together. |
| One published world | Proposed | Keep one canonical live timeline. Drafts are experiments based on a revision. Historical views come from published Live revisions. |
| Baseline and renderer | Proposed | Preserve Steve’s 0.3.1 court and Founding Hall as reference. Consolidate into the existing Godot project with the Node/WebSocket/SQLite backend. Preserve Three.js as reference. See [architecture decision](ENGINE-ARCHITECTURE.md). |
| Authoring permissions | Proposed | Named resident identity, equal authoring powers, one private active draft per resident initially, and separate publication checks. Which actions require both residents is open. |
| Camera and notepad | Proposed | One lore device unlocks both capabilities. Journal entries are private by default. Explicitly shared reports have their own lifecycle. Existing deployed camera access currently follows sign-in. |
| Asset provenance | Proposed | Stable asset and placement IDs with immutable asset revisions. Record derivation separately from scene attachment. Retrieve one existing Gallery asset before using generator services. |
| Scheduling and AI | Proposed | Record meaningful world changes as they happen. Consider daily portraits and Matrix or AI participation when the two residents have a concrete use for them. AI participation requires distinct identities and agreed access. |

## Open discussion with Steve

- What makes the court feel like Commons, and which elements should keep their current place and character?
- Which changes should either resident publish on their own? Which would you both want to see first?
- What should the in-world device feel like? What would you keep privately or leave for the other person?
- Which one thing would be fun to try together the next time you open the room?
