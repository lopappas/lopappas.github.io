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
- Each new spell must have an editable 0–5 damage and knockback rating and accurate secondary-effects text (None for damage/knockback-only spells) in `src/spellRatings.ts`; review these ratings when spell balance changes. Cooldown and cast speed are derived from the shared combat values. Cooldown ratings express availability: 5 bars for no cooldown, 1 for long cooldowns, and 0 for once-per-battle spells. Keep spellbook and offer Details on the shared entry/table components, and the Encyclopedia spell chapter on the shared table.
- Keep spell and upgrade descriptions consistent throughout the game. When an existing stat changes, update its numeric value in both descriptions wherever it appears. These value-only edits do not require separate approval. Preserve the rest of the approved wording.
- For a new spell or a new effect or behavior on an existing spell, suggest the exact in-game description and any affected upgrade wording before implementation. Wait for the user to approve the proposed wording before implementing the new spell, effect, or behavior. Ask before making other wording changes to approved descriptions.

## Sprite sheets and asset loading
- Treat sprite atlases as part of the asset pipeline, not optional artwork polish. Whenever a raster sprite is added, replaced, or removed, update its family's manifest, regenerate its sheet and generated cell mapping, and integrate every affected view through the shared sprite renderer. Use separate sheets for assets with different roles or loading lifecycles (relics, potions, combat characters/effects, etc.); do not combine distant or rarely used scenes into one giant startup sheet. Reuse existing lightweight SVG/glyph art when suitable rather than rasterizing it unnecessarily.
- Preserve the creator's original, lossless, transparent masters outside the published build. Crop away unrelated marks/paper, preserve proportions, colors, and original texture, and resize to the intended maximum display size. Standard for small hand-drawn UI icons is transparent WebP, 192 × 192 px per cell, quality 85, alpha quality 100. For pixel art, animation, or large scenery, choose dimensions and compression suited to that asset's actual display size; preserve crisp edges and transparency. Measure encoded size and visually check at normal and enlarged display sizes.
- For relics specifically, place masters in `wonderful-summit/source/art/relics/`, update `art/relics/manifest.json` with the correct relic ID and filename, then run `node scripts/build-relic-atlas.mjs` from the source directory (ImageMagick 7). Commit the generated content-fingerprinted WebP in `web/public/relics/` and `src/relicAtlasManifest.ts` together with the masters and manifest. Always use `RelicIcon` and `relicAtlas.ts`; do not introduce separate downloaded icon images for atlased relics. Other families should follow the same reproducible manifest/generator/shared-renderer pattern.
- Preload and decode frequently used sheets asynchronously, once per document, during idle time on the main menu or before the relevant screen/encounter. Do not block the title screen, load every possible sheet at startup, or make repeated requests per sprite or render. Keep one shared decoded image per needed sheet. Use stable content-fingerprinted URLs, a dedicated binary Cache Storage cache per family, cache-first lookup across visits, and a normal HTTP image-cache fallback if persistent storage is unsupported or denied. Invalidate only changed artwork; evict superseded entries only after the replacement is loaded and stored. Do not inline large images as base64 into the JS bundle, store artwork in localStorage, or cache game HTML/JS via the sprite pipeline.
- For each sprite change, verify correct IDs/cell positions, dimensions, transparent padding, compatibility at all display sizes, content fingerprint, and one shared load per sheet with cache reuse and restricted-storage fallback. Update existing atlas mapping/cache tests to cover additions and check the production build contains only the current optimized sheets, not the lossless masters or individual duplicate sprites. Compare total atlas/build bytes against the previous build (current seven-relic baseline: 36.5 KB, formerly 125.4 KB); explain material regressions and meet a reasonable per-icon size budget as the catalog grows. Preserve old deployed fingerprinted URLs when needed by already-open game sessions; do not let them enter new builds.

## Release versions
- Current scheme: 0.3.72-alpha, displaying the last numeric segment with two digits and preserving the suffix. Older release labels keep their original format. package.json remains the source for the home label.
- Small changes add 1 to the last segment; bigger changes advance to the next ten. Change the middle number only when the user specifies it; ask before exceeding 99.
- Use `npm run version:small` / `npm run version:feature` from wonderful-summit/source/, or an explicit version when requested. Bump once per published release.
- Add brief player-facing notes to the top of src/versionHistory.ts for every release; “Bug fix” is enough for small fixes. Include the exact model name in the release entry without waiting for a reminder. Retain prior entries. Run tests/gameVersion.test.ts when releasing. See source/README.md for details.

## Handoffs
- After a completed milestone or significant change, replace outdated information in PROJECT_STATUS.md with the current state, validation, unresolved issues, and next work.
- Git history is the change log. Do not duplicate every commit or test log in the handoff.
- The user's latest explicit instructions take precedence over older project notes.
