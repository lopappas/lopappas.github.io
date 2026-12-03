# Witch of Wonder — Agent Instructions

These instructions apply to Witch of Wonder in this repository.

## Start here
- Read PROJECT_STATUS.md before making changes.
- GitHub is the source of truth: lopappas/lopappas.github.io, branch master. Inspect the current branch head before editing; do not assume a scratch copy is current.
- The game source is in wonderful-summit/source/. The published build is in wonderful-summit/index.html and wonderful-summit/assets/.
- Use GitHub and GitHub Pages. Do not create or publish a ChatGPT Site.

## Work efficiently
- Keep file reads and tool output focused. Batch independent reads and checks.
- Use a short plan for substantial work; implement routine authorized changes without repeatedly asking for permission.
- Do not spawn subagents unless the user explicitly requests them.
- Keep this file and PROJECT_STATUS.md concise. Do not append conversation transcripts or a running activity log.

## Validation
- Run checks appropriate to the change. For game logic, use relevant tests and the production build; run the full suite when shared behavior or milestone scope warrants it.
- Do not add tests that merely duplicate low-impact text or styling changes.
- Once checks pass, do not rerun them without a new change, failure, or unresolved concern.
- Browser verification should target the changed interaction or a meaningful visual change. Avoid replaying unrelated tutorial sections, repeated screenshots, and browser restarts.
- Documentation-only updates do not require game tests, browser verification, or deployment monitoring.
- Report actual test results; a different test count alone does not prove a newer or older version.

## Publishing
- The user has given continuing approval to publish requested Witch of Wonder updates. After validation, publish without asking for separate release approval unless the user changes this instruction or a new approval restriction explicitly blocks the action.
- Keep source changes and their production build consistent in the same commit when updating the game.
- Use a guarded branch update against the inspected head. Do not overwrite newer remote work.
- Reduce deployment polling decisively: one status check per update by default. If publishing is still pending, report that clearly and stop polling.
- Check again only when the user asks or when investigating a reported failure. Do not keep the model active in a deployment-wait loop.
- Do not retry an already active deployment repeatedly. Inspect a failure before deciding on a retry.
- Distinguish committed, deployment pending, and verified live. Never claim a change is live based only on a commit or build success.

## Project decisions
- When the user asks for elemental colors, default to the player spell palette defined by `ELEMENT_COLORS` in `wonderful-summit/source/src/magic.ts`. Reuse the shared palette wherever possible.
- Player-facing tutorial labels use "Tutorial". Internal Tutorial 2.0 module names remain unchanged.
- The current tutorial is the main tutorial. Milestone 7 removed the old tutorial and its exclusive tests; retain shared game coverage.
- The user has explicitly approved the unrestricted developer panel for the live game.
- Preserve existing spell balance and behavior outside the requested change.
- Every spell must explicitly declare its shape category in the shared spell catalog (magic.ts): A continuous/flowing, B single-stroke geometric, C connected/intersecting components, D separate/nested components. Classify each new spell and re-evaluate the category and logical components whenever its trace changes. For Category C, use canonical reference strokes for logical components, with alternate joined paths as scoring variants when needed. Category C player spells receive individual stroke grading; keep recognition confidence and ink-length penalties unchanged.
- Keep each spell trace aligned with its scoring reference. When a trace changes, update its scoring variants and Practice demonstration and verify the exact demonstration scores 100% against the full spell catalog.
- Keep spell and upgrade descriptions consistent throughout the game. When an existing stat changes, update its numeric value in both descriptions wherever it appears. These value-only edits do not require separate approval. Preserve the rest of the approved wording.
- For a new spell or a new effect or behavior on an existing spell, suggest the exact in-game description and any affected upgrade wording before implementation. Wait for the user to approve the proposed wording before implementing the new spell, effect, or behavior. Ask before making other wording changes to approved descriptions.

## Release versions
- Current scheme: 0.3.72-alpha, displaying the last numeric segment with two digits and preserving the suffix. Older release labels keep their original format. package.json remains the source for the home label.
- Small changes add 1 to the last segment; bigger changes advance to the next ten. Change the middle number only when the user specifies it; ask before exceeding 99.
- Use `npm run version:small` / `npm run version:feature` from wonderful-summit/source/, or an explicit version when requested. Bump once per published release.
- Add brief player-facing notes to the top of src/versionHistory.ts for every release; “Bug fix” is enough for small fixes. Include the exact model name in the release entry without waiting for a reminder. Retain prior entries. Run tests/gameVersion.test.ts when releasing. See source/README.md for details.

## Handoffs
- After a completed milestone or significant change, replace outdated information in PROJECT_STATUS.md with the current state, validation, unresolved issues, and next work.
- Git history is the change log. Do not duplicate every commit or test log in the handoff.
- The user's latest explicit instructions take precedence over older project notes.
