# Witch of Wonder

Portrait mobile spell-painting roguelite.

## Run and build

Use Node.js 22.13 or newer.

```sh
npm ci
npm run dev
npm test
npm run build
```

The static build is written to `dist-pages/`. Copy its contents into the parent `wonderful-summit/` folder to update the hosted game. Relative asset URLs support subfolder hosting.

## Spell shape categories and forgiveness audit

Each catalog spell declares a shape category in src/magic.ts. See AGENTS.md for the classification and trace-revision requirements. Category C player spells use individual component scoring after successful recognition; the overall shape and global ink-length penalty still matter.

To compare the original and current scorer against deterministic synthetic drawing imperfections, run:

```sh
node --experimental-strip-types scripts/audit-spell-forgiveness.mjs
```

The JSON output reports per-spell and per-category quality, correct recognition counts, Wonderful casts and low scores, using 160 attempts per spell per scenario. The fixed seed makes repeated audits comparable; the samples are not measured player attempts.

## Game versions and history

The home page reads its version from `package.json`. Display labels pad the last numeric segment to two digits and preserve the `-alpha` suffix starting with 0.3.72-alpha.

Small changes increase the last segment by one: 0.1.40 → 0.1.41. Bigger changes (a new encounter, spell or feature) advance to the next ten: 0.1.40 or 0.1.44 → 0.1.50. Only change the middle segment when the user explicitly requests it. Do not automatically roll over after 99; ask the user for the next middle number.

Run `npm run version:small` or `npm run version:feature` to update both package files. For an explicit user-specified release, use `npm version 0.3.72-alpha --no-git-tag-version` with the requested version. Bump once per published release.

Add every release to the top of `src/versionHistory.ts`, with a few brief player-facing bullet points and the exact model name. “Bug fix” is enough for a small fix. Keep existing release labels. Settings → Version History shows them newest first, using the credits-style summit background and tap-anywhere return. Versions 0.1.00–0.1.03 are the earlier numbered releases displayed with two digits; unnumbered development predates this history. The history test checks ordering, duplicates, nonempty notes and agreement with the current package version. Build and publish the source and matching output together.

## Rarity balance

Uncommon spells cost 40 gold and Legendary spells cost 60. Spell rewards and merchant spell slots use 90:10 Uncommon/Legendary tier weights. Elite relic drops and merchant relic slots use 53:33:14 Common/Uncommon/Legendary tier weights, with prices of 50/70/85 gold. Each tier shares its weight equally among eligible items; missing tiers redistribute their weight proportionally. Offers exclude owned spells, prefer unowned relics, and never repeat an item within the same selection. Theodora's Keepsakes stay outside merchant and reward pools.

## Developer panel

Hold Spellbook for 1.5 seconds. Authorization is temporarily disabled for all players; grants apply locally to the current session. There is no account or API requirement in this build. Restore server-side identity checks before restricting access again.


## Encyclopedia

The home menu opens a single-page field journal with Spells, Relics, and Potions chapters, grouped by rarity. Entries use the live game definitions; developer-only spells are excluded. Spell entries include their current drawing shape and casting tips; relic and potion entries include effects and flavor text.

`ENCYCLOPEDIA_PREVIEW` in `src/encyclopedia.ts` currently reveals every entry because journey saving is not implemented. Session discovery tracking stays separate from inventory, so spending a potion or starting a new run does not erase a discovery. Once durable discovery storage exists, disable the preview flag to show question marks until collection. No encyclopedia data is persisted yet.

## Contact knockback

When an enemy hits Filadora, the attacker is pushed back by 150 units in Apprentice and 125 in Expert. Glass Bell adds 80 units to the first hit each battle, and an active Rejection potion adds 80 units per hit. Gravity Needle increases knockback by 10%. Enemy modifiers and the runway edge still apply.

## Combat traces

Apprentice traces last 5 active seconds and recharge for 2 seconds. Expert traces last 2.5 active seconds and recharge for 10 seconds. The canvas clock shows the time left on the trace. Practice traces remain until hidden, replaced, or the session ends, and the Spells picker has no Practice recharge. Guided tutorial lessons keep their scripted timing.

Successful casts of Wish and Alchemize dismiss their selected traces in Apprentice and Expert runs. When its spell comes off cooldown, the selected Apprentice trace brightens and glows as it reaches 150% saturation, then eases back to normal over one second.

## Practice

Practice opens above Encyclopedia on the home menu. All spells (including Ender) are temporarily available. Infinite ink defaults to on; turn it off to use normal ink and refill rules. The neutral golden slime absorbs repeated casts without attacking. Movement is off by default; switching it on enables a safe patrol affected by normal slows, roots, stops, and knockback. Upgrade all toggles the standard maximum upgrade on eligible spells. Existing ongoing effects retain their normal combat behavior. Reset restores ink and clears casts, effects, and damage totals while retaining the movement, upgrade, and ink switches. Practice does not modify run progress. Damage totals include direct hits and damage over time.

## Casting relics

Forgiving Calculus (Legendary) adds 3 percentage points of accuracy, capped at 100%, with a gold segment at the end of the quality bar. Recognition retains its normal ambiguity checks. Best drawings retain raw accuracy, excluding relic boosts. Perfected Spheredust (transformation only, outside loot and shops) makes the first fizzle each combat deal a flat 10 damage to every present enemy and apply 25 units of knockback. 7 leaf clover (Common) readies after six consecutive Steady-or-better drawn spells. The next attempt gains 7 accuracy points even if it would otherwise be Faint or fizzle, and consumes the bonus. Faint casts and fizzles reset unarmed progress; a fresh six-cast streak is needed after each boosted attempt. Bottled spells leave progress untouched. Filadora’s robes (Starter) grant +2% damage per distinct raw Wonderful spell for the current run. Artisan robes (Rare) replace them and raise every earned and future bonus to +4%. Other combat counters reset between combats. Bottled spells receive Calculus and can qualify for Artisan robes, but do not consume a drawn-spell streak.

Stellar potion is a Common green-liquid bottle. Its non-stacking +10 accuracy points apply only to the next drawn casting attempt, including a fizzle, and do not change raw best-drawing scores or affect bottled spells. True Wonderful achievements appear as green diamond superscripts after the complete spell name. Tap the equipped robes to see the total damage bonus.

Perfected Sphere is a Legendary relic granting 15% spell damage. Its hidden fizzle outcome must stay out of player-facing descriptions and lore. Shattering during combat replaces it with a single Perfected Spheredust, immediately deals 25 flat damage to present enemies with strong knockback, flashes grayscale for 0.2 seconds, and plays an original synthesized retro fracture effect. Outside combat it transforms without combat damage. Normal shops, elite rewards, developer grants, and transformation enforce unique relic IDs. Sphere cannot be reacquired while Stardust is owned.

Run and act ending screens show best and worst drawings side by side, best on the left. Both use original strokes and raw accuracy; the worst excludes fizzles and keeps the earliest drawing on ties. The records include battle, bottled, and event casts, survive encounters, and reset on a new run.

Drawn casts track an encounter-local spell streak. The fourth and later consecutive casts of the same spell snapshot a 0.75 damage and knockback multiplier, including burns and ground effects. A different successful drawn spell resets the streak; fizzles and bottled spells leave it intact. Bottled spells always bypass this penalty.

Chronos Denalis freezes at every successful quality, including Faint against rocky enemies, retaining all prior duration endpoints and upgrade scaling. Its 20-second cooldown starts at launch and advances only with combat time. A blocked attempt preserves the drawing and all cast bonuses; the canvas displays an italic cooldown message. Active spell cooldowns appear beneath player health. Bottled Chronos ignores and does not change the cooldown.

Slime Mother has 450 HP and retains the killing spell’s knockback during her death animation. The split and offspring location follow her final pushed position. Snowman and Scorchy stay in place until the offspring appear.

Theodora’s Coinpurse is a keepsake granting 60 gold once upon collection. Untouched Box grants one unowned non-keepsake relic, with existing rarity weights and normal duplicate and starter restrictions; an Artisan robes gift performs its normal takeover. Madora’s Earring grants 5% spell damage. Giant Inkwell increases maximum ink from 100 to 120, without a drawing-cost discount. Reloading takes up to one second based on the missing fraction of total capacity. Stale drawn casts briefly gray only their casting paper and show a fading stale label. Cooldown labels use the spell sigil, the word cooldown, and remaining seconds. Calculus gold and green segments share a flush edge within the quality track.

New adventure runs start with 50 gold before keepsake bonuses. New runs draw three distinct keepsake offers uniformly without replacement; the offers remain fixed until another run starts. Every keepsake has a 3/5 chance to appear in the current five-item pool. Only offered keepsakes may be selected. Perfected Spheredust uses a circular cluster of individual dots in all relic displays. Stale feedback is labeled “Stale”, lasts 0.975 seconds independently of the cast animation, and uses 30px text. The Calculus gold segment stays flush on the left and has a rounded cap on the right.

Dewdrop, Hearthspark and Little Sprout interpolate base damage within each quality tier: 6–10 at 45–59%, 15–20 at 60–69%, 24–28 at 70–79%, 33–40 at 80–89%, and 42–48 at 90–100%. Base damage rounds to the nearest whole number. Their upgrades add 20%. Starter knockback ranges from 18–26 at 45–59%, 38–46 at 60–69%, 58–66 at 70–79%, 78–90 at 80–89%, and 104–120 at 90–100%. Values from 60% onward interpolate linearly and round to the nearest unit. Aquaspout and Bramble Leaf deal 110% of base Dewdrop damage at the same quality, retaining fractional damage. Aquaspout+ increases damage by 20%; Bramble Leaf+ increases it by 20%. All final knockback distances round to the nearest half unit after bonuses, elemental defenses, and enemy-specific resistance, before the runway boundary caps movement. Other damage curves are unchanged. The shape-quality bar uses the normal rounded fill without Calculus; equipping Calculus instantly enables flush segments and a gold right cap, including a decorative cap when the actual accuracy gain is zero.

Moss Locket heals 4 health after each victory, capped at Filadora’s current maximum. Firestorm, Drudge Bog and Tidalcrest cost 50 gold at either merchant. Stellar’s player-facing description reads: “Your next cast gains 10% spell quality. Does not stack with other stellar potions.” Its consumption and non-stacking behavior are unchanged.

Spell rewards occur every third combat victory and offer two distinct unlearned spells (or fewer if the collection is nearly complete). Regular battles begin with a player-controlled review: large spell symbols and names in stable spellbook element groups. Newly learned spells get a subtle highlight until acknowledged with Ready. The review stays open indefinitely; Ready dismisses it immediately and starts combat. Battle time, input and enemy countdowns remain paused until then. Tutorial and practice retain their existing entry flows.

Pre-battle review hides visible element headings while retaining grouped spell positions and accessible group labels. Tapping a spell immediately opens a compact description dialog using the live spell description. Close it with its 44px close target, an outside click, or Escape; focus returns to the inspected spell. The underlying review is inert during inspection, and outside dismissal never starts combat. Ready remains the only way to begin combat.



## Tutorial 2.0 — milestones 1–7 complete

The main menu's **Tutorial** button opens Tutorial 2.0. The old tutorial, its combat integration, styling and exclusive tests have been removed. Shared game and elemental-resistance coverage remains.

The tutorial teaches Fire/Nature/Water counters, spellbook selection, guided drawing and casting, clearing spilled ink, refilling, and healing. Filadora's dialogue uses the bundled Kurale font, fading letters and pencil audio; completed lines wait for a tap. The goblin compares real 48% and 100% Hearthspark casts, then awards Colorful Rock and requires inspection. Your Final Test provides free controls against one full-health random elemental slime, with full resources, Colorful Rock and a retry that retains the element.

Existing review links remain supported and start fresh sessions:
- Full tutorial: `https://lopappas.github.io/wonderful-summit/?tutorial=2`
- Goblin lesson: append `&milestone=4`
- Final test: append `&milestone=5`

Milestone 6's full-sequence coverage and user-confirmed browser/device verification are recorded in `docs/tutorial2-verification.md`. Milestone 7 removes the retired implementation while preserving the verified Tutorial 2.0 sequence.

## Wish

Draw a plus sign with two equal-length lines crossing at their midpoints. This Legendary Ancient spell can be activated once per battle, including through a spell bottle. It grants armor and adds percentage points to battle damage and knockback. Armor absorbs damage before health and is spent first on each contact. Wish+ adds 3 armor, 5 damage percentage points and 3 knockback percentage points.

At 45–49%, casts grant 3 armor, +5% damage and +5% knockback. At 50–59%, they grant 5 armor, +8% damage and +7% knockback. At 60%, the values are 6, +11% and +9%. They rise at 80% to 11, +22% and +15%, and at 100% to 20, +34% and +24%. Values between those anchors are interpolated and rounded to whole points. The firework spirals upward and bursts into stars that form a purple and gold pixel witch hat. Four seconds after the burst, the hat settles at 20% opacity for the rest of combat. When the firework silhouette appears, three rising stat cards above Filadora show the original armor grant, damage bonus, and knockback bonus for 0.8 seconds each, using the same style as the Goblin King.

## Snowman

Draw a geometric top hat in two strokes: a rectangular crown open at the bottom and a single horizontal brim joining its two lower ends. Snowman is a Legendary Water summon with a 30-second cooldown. It moves 15.5 world units per second from the player's contact line, up to 250 units ahead. It stops when an enemy is within 50 units, throws immediately at the nearest target, and waits two seconds between throws. Enemies hit Snowman immediately on contact for 1.5 times their usual damage, then wait 1.5 seconds before they can hit it again. Snowman stays in place when hit, and enemies can still be knocked back by other effects. Snowballs give a rounded push of 8.5–17 world units across successful cast qualities, including 14 at 80%, before additional bonuses and enemy defenses. Snowball damage uses the standard Water matchups. A health bar floats above the guardian.

To get Snowman's base HP, multiply cast quality by 1.2, round up to a multiple of 5, then multiply by 1.55. Snowman+ multiplies that health by 1.2, with no flat HP bonus. Each snowball deals one fifth of cast quality, rounded down. An 80% cast gives 155 HP and 16 base damage, or 186 HP and 17.6 base damage when upgraded. Snowman inherits half of the player's combined spell damage boost at summon time, so +120% becomes +60%. The upgrade raises attack range to 60 units and knockback to 10.5–18.5 units (15.5 at 80%). Snowman lasts for the rest of the battle at every successful cast quality unless defeated or replaced by a recast.

## Scorchy

Draw a circle, two upward triangles, and a wide D turned clockwise so its flat edge sits on top. The outer eye corners line up with the ends of the grin. Scorchy is a Legendary Fire summon that hovers and bobs. A small ember stays in its mouth until it spits a fireball.

Scorchy shares Snowman's movement, contact rules and cast-time damage bonuses. Its attack range is 40 units, or 50 with the upgrade. The upgrade also adds 20% HP and raises damage by 10%, from 18 to 19.8 at 80% cast quality. Its base HP is 1.2 times cast quality, rounded up to a multiple of 5. It fires immediately in range, then every 1.4 seconds, or every 1.2 seconds when upgraded. At 80% quality Scorchy has 100 HP and 18 base Fire damage per shot, or 120 HP and 19.8 base damage when upgraded. Both versions deal 2–3 base knockback depending on cast quality. Fireballs ignite wooden shields. A shield keeps protecting its bearer while it burns and breaks after two seconds. Its 30-second cooldown is independent, and both summons can be active together. Scorchy lasts for the rest of the battle at every successful cast quality unless defeated or replaced by a recast.

## Flame Blade

Draw an inverted cross with a long vertical line and a shorter straight crossbar near its lower end. Flame Blade swings 110 units ahead and deals Fire damage to every enemy in reach. It applies 30% of the standard spell knockback curve at the cast quality. An eligible swing shares one Black Flash roll across all targets.

## Torrent
Uncommon Water spell with the approved two-stroke blowhole glyph: two mirrored arcs sharing a bottom point, with an open center and no vertical jet. Drops one large orb per second. One randomly selected slot in each group of four aims at a random present enemy and follows it during the fall. Other orbs land at a random point on one of the encounter’s walkable enemy lanes, including lanes used by future arrivals. An aimed orb uses a random landing point if no enemy appears during the fall. Each landing splashes an elliptical area (65 × 35 world-unit radii), applying 13 base damage and 25 knockback before applicable modifiers to each present foe caught within it. Element, shields, rocky defense and the Goblin King’s crown still apply; actual drawing quality controls defenses and a 5/8/11/14-second Faint/Steady/Beautiful/Wonderful duration. Each orb falls for 650 ms; the last splash fades for 400 ms after the final impact.

Cooldown: 12 seconds. Recasting replaces the current Torrent. Its damage upgrade adds 20%, making 15.6 base damage; cast bonuses are snapshotted, and each cast rolls Black Flash once and all its landings share the outcome. The bubbles apply damage and knockback on splash. Spell bottles, practice, encyclopedia, rewards, shops and developer grants use the same definition.

## Performance review
Performance milestones 1–2 add an optional Developer-panel monitor, stop idle combat/practice/dialogue animation loops, separate live battlefield subscriptions from displayed controls, and memoize the original scenery. Reports distinguish control and battlefield commits. See [the performance guide](docs/performance.md) for capture steps, metric limits, local baseline and remaining milestones.

### Faint quality range (0.3.7)

Both modes accept unambiguous spells at 45% quality. Faint spans 45–59%, with the previous Faint minimum and maximum damage/knockback preserved at 45% and 59%. Within-tier duration, slowdown and placed-effect ranges follow the same mapping. Scores, stored drawings and accuracy bonuses retain their actual values. Steady begins at 60%; higher tiers are unchanged. Recognition still requires a seven-point lead over the next candidate, so accuracy bonuses cannot resolve ambiguity. The tutorial’s scripted weakest Faint cast is now 45%, preserving its original damage demonstration.

### Goblin King commands

The King has 800 HP, deals 15 base damage to Filadora per hit, and greets the Witch at the start of battle, then calls its first command after 8 seconds of battle time. Subsequent commands begin 17 seconds after Summon, Defense or Charge, 15 seconds after Yum!, and 15 seconds after I AM KING!. Chronos Denalis pauses his command timer, windup, and dialogue for the duration of its stun. He rolls from currently eligible commands, using each before repeating and never repeating back to back. “Guards, attack!” can be chosen twice. The King finishes his four-second call, then the minion takes 0.63 seconds to drop onto the right side of the runway, loses 60 HP on landing, and is stunned for 2.5 seconds. The King takes 80% less knockback during the four-second windup and resumes his march seven seconds after the call starts. Yum! can recur whenever he is missing at least 100 HP. The apple falls for 1.2 seconds while the King stands still, then crunches and restores up to 125 HP on impact.

Defense reduces movement speed by 45%, reduces spell knockback by 80% before bonuses, blocks extra slows, quarters the normal boss root duration, cuts spell damage taken by 30%, and halves spell stun durations. Potions work normally. His hits against the player deal 20% less damage and trigger half recoil. His sword grows 35% over the first 1.5 seconds of Defense. Charge doubles his current marching speed and multiplies incoming knockback by 1.35 until the next command. Chevrons and dust mark the charge.

I AM KING! becomes more likely over time. The King takes 80% less knockback during its five-second windup. After the windup, it clears current negative effects, adds 50 armor, and grants lasting +15% movement speed, −15% knockback taken and +10% contact damage. Permanent bonuses stack additively. During Defense and either protected windup, the temporary resistance replaces the permanent percentage for applicable knockback and gains 2 percentage points per completed I AM KING! buff. The King starts with 0% base knockback resistance. Both forms of resistance cap at 100%. Each completed boost shows the accumulated speed, damage, and sturdiness bonuses plus the 50 armor gained one at a time in individual rising spell-paper popups above the King as the goblin face starts to appear. Each boost plays Wish’s launch and burst sounds pitched down 13% with a quiet dissonant layer, and launches a green and yellow firework that refreshes the goblin face in the sky. The face stays visible for the battle. Timed badges beside the King’s health bar show Defense, summoning, the boost windup, and the falling apple. The shield persists through temporary knockback resistance. The King vibrates gently during the boost windup. A hovering arrow and dotted runway marker show where the summon will land, and an apple heal highlights the recovered HP and floats a matching stat card above the King. The King wears his crown for the whole battle. When defeated, he topples and remains on the runway through the victory screen. Surviving summons flee to the right, and victory appears one second after the last one leaves the screen.

### Pre-rendered aurora (0.3.9)

Opening and home skies share three lossless WebP ribbons exported from `art/aurora.svg`. Their original CSS transforms, independent timing, opacity and reduced-motion behavior remain. The runtime no longer uses the live group Gaussian blur. Symmetric 18-unit padding preserves each ribbon’s original transform center and avoids clipped glow; 4.5 pixels per SVG unit covers the high-density phone layout. Images are approximately 2187×614, 2160×715 and 2115×721, totaling 560,150 bytes before transport overhead. The original vector source is retained for future art changes.

Regenerate from source/ with `python scripts/render-aurora.py` using Python/Pillow, system librsvg 2.46+ and libcairo. These are export-time tools, not game dependencies. Vite emits content-hashed image files alongside the bundle. The HTML preloads all three layers while fonts load to reduce delayed sky appearance. Offline comparisons of three frozen poses retained the soft artwork with minor differences at overlaps and transformed blur edges. Local Chromium preview is blocked by the environment’s socket restriction; Safari rendering and the five-minute phone heat comparison remain to be checked. Continuous decorative animations still consume power; this release only removes live blur work.

### Centered traces and developer grants (0.3.10)

Canvas guides center their complete shape bounds inside the existing 100-unit SVG view box, retaining size multipliers, fades and recognition geometry. Progressive tutorial/practice traces use complete-shape bounds so the drawing and brush do not drift as the trace progresses. Practice lesson paths are prepared once per selected spell.

Developer panel: “999 max health” sets and refills health to 999 for the current run (including an active battle); healing, health labels and later encounters respect that cap. New runs and authored tutorial resets retain their normal defaults. “Upgrade owned spells” grants one normal upgrade to every currently owned eligible spell, without learning spells or spending gold; non-upgradable spells are skipped. Both actions also work directly in combat without a run callback.

### Creator-drawn relic artwork

Keep creator-drawn transparent, lossless WebP masters in `art/relics/` (outside the deployed build). Add each relic ID and filename to `art/relics/manifest.json`, then run `node scripts/build-relic-atlas.mjs` with ImageMagick 7. It generates a single 192×192-per-cell, quality-85 transparent WebP sprite sheet and its layout manifest, using a content-fingerprinted filename. Commit both the original and generated changes. Normal builds use the committed generated assets and do not require ImageMagick. The shared RelicIcon renders the correct tile in every view; the main menu prepares and decodes the sheet in the background. A dedicated browser Cache Storage entry retains it across visits and replaces it when the artwork changes, with ordinary HTTP caching as a fallback. Keep the original sketch proportions and colors, crop away unrelated drawings, and remove the paper background without redrawing. The shared UI displays the original transparent sprite artwork without a colored backing, with a 0.7 CSS pixel black outline following the artwork. Existing relics without custom art retain their original icon.

### Player health and contact balance

Apprentice reduces enemy movement speed by 6%, 12%, 20%, or 30% with one, two, three, or four or more living, present enemies. Expert reduces speed by five percentage points per additional living, present enemy, capped at 15%. The crowd multiplier refreshes each simulation frame and combines with spell slows. Base movement speeds are independent of trail stage and play mode. Elemental and offspring slimes move at 23 units/s; shielded slimes move at 22 until their wooden shields are destroyed, and rocky slimes move at a fixed 20 units/s. Slime Mother moves at 20, Goblin King at 16, goblins and summoned goblins at 25, and spiders at 32 units/s. Twin Thicket starts with one elemental slime and spawns a different-element slime at 4.5 active combat seconds. Goblin Lookout adds a random elemental slime at 2 seconds. Upper Meadow starts with one random elemental slime, adds a shielded slime at 5 seconds, and a spider at 12 seconds. Rocky Clearing starts with one rocky slime and adds another at 3 seconds; Woodland Barricade’s rocky slime arrives at 5 seconds. Filadora starts with 70 HP. Healing potions restore 15, Theodora’s healing restores 20, and regular and restored Forgotten Campsite rests recover 35% of the current maximum health, rounded to the nearest whole HP. Heart Rock may increase the maximum. Contact damage to Filadora is independent of trail stage and play mode: regular/elemental/shielded slimes 7, rocky slimes 9, goblins (including summoned minions) 12, spiders 7, Slime Mother 16, offspring 7, and Goblin King 15 (12 in defense), plus his existing additive boosts. No automatic trail-stage speed or damage increase remains; the separate guardian contact damage bases remain. Rejection and Constellation armor retain their existing behavior.

### Spell detail ratings

The spellbook and spell-offer popup share `SpellEntry` and `SpellStatTable`; revealed Encyclopedia spell notes use the same table. A separate Details button can never start the hold-to-learn action, while the progress ring spans the complete offer card. `src/spellRatings.ts` defines editable damage and knockback ratings for every spell (including upgrade overrides) and secondary status/summon/resource effects (None when damage and knockback are the only effects), using an 80% neutral-target cast as the reference and practical sustained-damage estimates. Cooldown and base cast hold come from combat data. Cooldown bars express availability (none 5, 8–10s 4, 12s 3, 15s 2, 30s 1, once/battle 0); cast-speed bars express speed (very slow 1 through very fast 5). The four supplied Font Awesome icons are preserved as source SVGs and inlined by the shared table. Difficult Spell Forgiveness applies to Drudge Bog and Scorchy; the all-spell bonus remains unchanged.

Relic balance: Legendary relics replace Rare relics with 14% tier weight and 85 gold pricing; Common/Uncommon weights are 53/33. Mind Rune retains its existing 12% cast reduction. Midnight Stone grants 3/5/7/10/15/20% damage at ink expenditure thresholds 0/20/30/35/40/45; its tiny lower-left canvas icon glows faintly at 20, moderately at 30, and strongly at 40. Owned Mind Rune shows reduced cast timing in spell detail tables. Ordinary Fern starts at +20% damage and halves per distinct non-starter spell. Black Flash requires Beautiful (70%+) direct damage spells with knockback: 1/15 normally, 30% after a successful flash, double direct damage and 1.5× knockback. Any non-flashing cast or fizzle breaks the chain; delayed effects retain their own cast outcome. Impossible Shale curses for 4 damage per second.

Current boss and spell tuning: the Goblin King deals 30 guardian contact damage before permanent boosts (20 base × 1.5), and has a 0.58-second attack windup. Defensive roots last one quarter of their usual boss duration. Bramble Leaf+, Flame Blade+ and Sneaky Vine+ each gain 20% damage. Scorchy explosion radius is 80/100 units and stun duration 1/1.2 seconds (base/upgraded). Thistle Bush+ adds 0.75 damage per tick, reaching 5 at 80% quality. Spores bypass wooden shield protection. Alchemize rolls rare potions at 50% odds for 70–79% casts. Fury is consumed only by damaging drawn spells, not utility spells or fizzles. Firestorm retains fractional Midnight Stone tick damage in combat and its preview.

Spell balance (0.5.69-alpha): Eruption direct damage is 60 at 80% quality, scaling from Hearthspark, with its existing 13.6% upgrade and magma behavior. Cursed Twig scales its prior damage curve to 110 at 80%. Tidalcrest+ adds 20% damage; all Tidalcrest knockback is 10% greater before half-unit rounding. Flare Bolt direct damage is 135% of base Hearthspark, with a 15% upgrade; its three burn ticks total 25% of direct damage before transient shield/King defenses, Midnight Stone and Black Flash. Fire-element foes now accept burn with the normal 75% Fire resistance. Drudge Bog+ adds 0.5 damage per tick; Firestorm+ ticks for 4 damage, and both spells share base/upgraded duration curves respectively. Practice keeps its selected trace but hides it while spell selection is open.

Spell balance (0.5.70-alpha): Firestorm/Firestorm+ deal 6/7.5 DPS (3/3.75 each half-second), independent of cast quality. Drudge Bog base damage tiers retain their prior proportions scaled by 0.9; Bog+ adds 0.5 per tick (4.5/5.5 DPS at 80%). Eruption deals 48/54.528 initial damage at 80%, with unchanged upgrade ratio and magma. Snowman has 155/186 HP and 14/15.5 rounded knockback at 80%, no flat HP bonus, and its existing quality progression.

Current tuning (0.5.71-alpha): taps under three CSS pixels of movement do not enter the combat, practice, or bottle drawing; scoring and drawing snapshots also discard zero-length strokes. Shroomy+ has a three-spore cap per enemy instead of two, unchanged damage and 4% slow per spore, 270-unit range and 10% higher fire rate (2.6/1.1 seconds per shot). Cursed Twig totals 90/103.5 at 80% quality (base/upgraded), scaling the existing curse curve with a 15% upgrade. Game Settings → Upgrade details is off by default, persists locally and reveals the numerical upgrade preview; compact guardian summaries replace the former detailed text.

Spell balance (0.5.76-alpha): At every successful cast quality, Bramble Leaf, Aquaspout, Tidalcrest, Sneaky Vine and Puddle Guard use 1.1×, 2×, 2.2×, 2.6× and 4× the neutral starter knockback respectively, before final half-unit rounding. Puddle Guard deals 25% of starter damage; its upgrade adds 15% knockback (4.6× starter), with no additional damage. Sneaky Vine’s knockback rating is now four bars at the 80% reference cast.

Spell balance (0.5.77-alpha): Flare Bolt uses 0.5× starter knockback; Flame Blade and Bramble Leaf use 1× at every successful cast quality. Damage and other effects are unchanged. Flame Blade now has a three-bar knockback rating.

Spell balance (0.5.78-alpha): Tidalcrest damage uses 1.5× starter damage, Sneaky Vine 2×, Flame Blade 2.2×, Cursed Twig total poison 2.75×, and Carve 3.33×. Existing combat damage rounding, upgrade bonuses, stun, poison timing, knockback and all other spell damage are preserved.
