# GRAVIX gameplay overhaul

## Release candidate

- **Campaign:** 60 playable chambers, six worlds, six multi-phase bosses, and two secret rooms. The 30-room expansion adds Frozen Dimension, The Void, and Gravity Core to the previous campaign. The original room IDs and save key stay in use.
- **Implemented modes:** Campaign, UTC Daily Challenge, seeded Endless, Limited Moves, and Hardcore. The Challenge Lab hosts the three additional modes and the Logic Level Editor. The daily rotation expands to 28 route-certified layouts while earlier date links retain their original rooms.
- **Physics and encounters:** Ice reduces transverse damping, null zones preserve drift, magnets attract or repel, singularities have lethal centers, conveyors apply a directional force, and portals preserve velocity. Boss phases can activate or remove platforms and redirect projectiles. The final area uses Dual Gravity and Echo in its approach chambers and projectile routing plus evacuation in the final encounter.
- **Progression:** 25 achievements, 15 skins, five trail options, two secret chambers, best records, daily streaks, and local successful-attempt totals. Action and daily results can be shared as links or downloaded as branded PNG cards.
- **Settings and saves:** Master, music, effects and mute controls. Custom gravity letters coexist with arrows. Reduced motion and high-contrast controls are persistent. Campaign save import is bounded and validated. Export creates a JSON file. Import and reset require confirmation.
- **Deployment:** Next.js production build, original favicon, Open Graph and Twitter image routes, allow-all robots policy, and a retryable error screen. No external runtime service or required environment variable. The app has one public pathname and shared variants use queries, so no multi-page sitemap is needed. A live deployment URL has yet to be verified.

### Verified results

- Clean `npm ci`, lint, strict TypeScript, and the optimized production build passed. Next.js used a localhost metadata fallback for the local build. Verify absolute social preview URLs on the deployed domain.
- **98 Vitest checks and 14 Chromium scenarios passed.** They covered all 60 campaign clears, six boss encounters, both daily rotations, seeded challenge witnesses, editor validation and share codes, accessibility settings, result downloads, save workflows, and static metadata routes.
- Production captures at desktop and mobile viewport sizes were inspected. Updated captures of the Cryo Sentinel, the Singularity, and the Gravity Core are included in the documentation.

### Remaining work

Dedicated individual, world and full-campaign speedrun modes, local replay storage, and ghost racing remain open. No speedrun menu item is exposed. The editor supports one linked pressure-plate circuit and one wormhole pair per custom room. Endless difficulty climbs through three mechanic tiers and continues generating variants at the highest tier. The final encounter redirects energy projectiles. A combined real-time Echo and Dual Gravity fight and reflective beam optics remain unimplemented.

Automated solves verify reachability and regression coverage. Human playtesting is still needed for difficulty pacing, input feel, and perceived boss variety. Physical mobile devices, non-Chromium browsers, public deployment, and FPS measurements remain unverified.

Resume with speedrun timing and recording on both simulation clocks. Store replay data separately from campaign progress, then add local ghosts and verify the full campaign split sequence before exposing Speedrun.

## Menu and input corrections

- The reactor background is attached to the full menu shell. The centered content column no longer clips the grid or lighting. The menu adds orbiting debris, a pulsing distortion lens, larger controls, in-flow progress, and a fullscreen toggle.
- Logic Mode retains complete deterministic slides. The animation is faster and a renewed current-direction input cancels a stale follow-up. Action Mode applies the newest pending direction at the next 60 Hz tick, preserves movement momentum, adds braking on a direct reversal, and clears pending input on pause, overlays, and restart. The HUD identifies the current mode and action gravity direction.
- ESLint, strict TypeScript, the optimized Next.js build, **58 Vitest checks**, and **nine Chromium scenarios** passed. The browser suite replayed all 30 chambers and tested fullscreen, touch, mid-flight input, repeat suppression, logic follow-up cancellation, and restart. Real menu captures at 1366 × 768, 1536 × 864, 1920 × 1080, 2560 × 1440, 3440 × 1440, 820 × 1180, 360 × 640, and 390 × 844 were visually reviewed.

## The Rift expansion

The original 13 chambers, tilt transitions, and solver remain in use. The Rift adds 17 playable rooms, bringing the total to 30. The world map alternates seven new solver-backed logic puzzles with five real-time action and escape rooms and three machine encounters. Two further rooms are hidden behind progression.

- Real-time stages run a separate fixed 60 Hz simulation. Players can change direction mid-flight while momentum carries through, and the accumulator keeps input, hazards, and countdowns tied to simulation time. Moving lifts carry riders. Presses displace or crush them. Position, rotation, and duty cycles drive blades and lasers. Cracked platforms fail on contact or when a containment surge reaches them.
- Pressure Breach and Whiteout Run combine countdowns, rising containment, and destructible terrain. The Lenskeeper uses two gravity-steered projectile receivers. The Bastion exposes a core after two timed interlocks. The Fracture Heart combines a latch, a redirected projectile, and a rising-surge escape.
- The violet Rift environment has different arena art, animated machinery and pilot feedback, particle bursts, and a layered procedural soundtrack.
- Local progression includes five achievements, four skins, the two hidden vaults, bonus objectives, and independent best time, shift count, and star records. Existing records are read under the same save key. V2 saves without a skin select the default.
- Daily challenge links are UTC-date-addressable and draw from ten tested variants of the five authored action layouts. Share uses the system share sheet or clipboard with a copyable text fallback. Playing requires no account, database, backend service, or credentials. Next.js still builds with the existing Vercel configuration.

## Expansion boundaries

The daily rotation repeats after ten days. Sharing includes the result text and a playable link. A hosted leaderboard, uploaded replays, and live Vercel deployment are outside this build. Browser checks use Chromium, including mobile emulation.

## Rift verification

- Clean installation from the lockfile, ESLint, strict TypeScript, and the optimized Next.js build passed.
- All 55 Vitest checks passed, including unchanged baseline logic routes, seven new solver routes, ten real-time room recordings, ten daily variants, and hazard and progression checks.
- All six Chromium scenarios passed against the production build. They replayed all 30 chambers, checked transitions between engines, restored records and selected skins, unlocked both secret rooms, copied a challenge link, and cleared a daily challenge in a mobile viewport after testing pause and touch input.
- The Bastion and phone-sized daily results were captured and visually reviewed. The desktop arena was resized so the direction controls fit within a 720-pixel-tall viewport.

## Portfolio documentation

The README and [portfolio case study](docs/PORTFOLIO.md) document the Rift build. The banner, production screenshots, and Slipstream recording live in `docs/assets`. All 55 unit tests and six permanent Chromium scenarios passed again during the documentation refresh. A separate capture scenario also passed.

Refresh both documents after major milestones. Verify any new room counts and test results, update the screenshots when the interface changes, and replace the repository and demo placeholders once their URLs are confirmed.

## Previous overhaul baseline

## Audit

The original campaign treated crystals as optional, allowed completion by simply passing through a portal, and validated short routes in a separate grid model. The par values tracked those one-to-four-tilt routes. Permanent hints often described the whole answer. Progression had no choice between a practical clear and a collectible detour. The interface opened inside the first chamber, and physics timing could change the corner a robot reached.

## Implemented in this build

- A cinematic title screen with Play, Continue, Campaign, settings, and help.
- Thirteen authored chambers across two sectors. Three short tutorials teach cores, keys, and a crate circuit. The ten remaining rooms have solver minima between six and fifteen tilts and increasingly combine mechanics.
- Mandatory reactor cores, keyed and circuit interlocks, matched docks, amber bonus pickups, progressive opt-in hints, and separate move and bonus stars. Personal best time and fewest tilts are saved separately.
- Simultaneous dual gravity, recorded Gravity Echo, anchorable crates, limited charge with single-use batteries, and room transformation through latching gates and breakable stops.
- Shape-coded key doors, cube-only pressure plates, wormholes, turn-based scanning beams, one-way grilles, reversal tiles, and a short post-settle cooldown in Reverse Logistics.
- Deterministic tile-aligned collisions and acceleration-shaped rendering, buffered direction input, pause, and fresh state on retry. The solver calls the same transition function the browser uses.
- Reactor animation, differentiated Laboratory and Foundry boards, collection bursts, impact feedback, and procedural ambient tones.
- Version 2 saves archive original results and preserve audio preferences and death counts. Old clears do not unlock rewritten rooms with different rules and scoring.

## Verification

- Clean npm install from the lockfile, strict TypeScript, lint, and the production Next.js build passed.
- All 29 Vitest checks passed. The solver validates minimum clear distances, authored three-star routes, and mandatory wormhole and anchor use.
- All three Playwright Chromium scenarios passed. Browser automation cleared all thirteen rooms for 39 stars, restored those records, and exercised hints, settings, failure and retry, and phone-sized touch and swipe controls.
- The title, finale board, and phone screenshots were captured and visually reviewed.

## Scope before The Rift

This is the first playable overhaul campaign, 13 of the planned 100 rooms across two of six worlds. The Interlock is a combined-systems finale. Dedicated multi-phase bosses and real-time escape sequences are still pending.

The game uses deterministic lane physics inside Phaser, replacing the prior Matter simulation. A tilt is committed until objects settle. Visual acceleration, momentum through wormholes, actor blocking, and a one-input buffer preserve feedback without allowing mid-cell changes. The active laser beat is tied to the next tilt. Real-time machinery and momentum precision chambers need an explicit fixed-step simulation and recorded test fixtures.

Moving platforms, rotating blades, real-time moving lasers, crushing walls, disappearing platforms, conveyors, zero-gravity fields, black holes, magnets, beam redirection, and rotating or translating geometry remain pending. Daily and endless puzzles, challenge and speedrun modes, achievements, cosmetics, sharing, local replay storage, IndexedDB, and the editor remain pending. The interface only exposes the shipped campaign and settings.

Vercel configuration remains standard Next.js. A live deployment and physical-device testing are outside this verification pass.

## Original expansion plan

1. Playtest the 13 rooms with first-time players. Use observed stall points and hint usage to tune progression.
2. Author the next seven medium rooms. Give each its own state-space route and three-star path. Extend the simulation for timing-driven stages before adding escape sequences.
3. Build a multi-phase boss and a real-time escape room as separate fixtures. Record inputs that independently cover each phase, fail state, and restart path.
4. Add the remaining worlds and advance toward 100 authored rooms. Build replayability modes after the campaign mechanics are stable.
