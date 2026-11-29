# GRAVIX · Gravity Protocol

**Gourab Krishna Saha**  
[Portfolio](https://portfolio-gks-10.vercel.app/) · [GitHub profile](https://github.com/gourab-arko100) · [LinkedIn](https://www.linkedin.com/in/gourab-krishna-saha/)

GRAVIX is a browser puzzle-platformer that combines solver-validated gravity puzzles with real-time action chambers and phase-based bosses.

**Project repository:** Public repository URL pending. [Developer’s GitHub profile](https://github.com/gourab-arko100)  
**Live demo:** Vercel URL pending. [Play locally](../README.md#getting-started)

## Project overview

The player steers a robot using four directions of gravity. The Laboratory and Foundry teach core mechanics, and The Rift introduces mid-flight control. Frozen Dimension, The Void, and Gravity Core add ice, force fields, wormholes, and phase-changing geometry. Both engines feed a shared campaign, local progress tracker, and responsive interface.

## Problem and objectives

Early chambers could be cleared by reaching the exit with few meaningful decisions. The redesign introduced mandatory objectives, optional bonus routes, and authored solutions. The next challenge was adding action gameplay while preserving the existing logic rules and saves.

- Make authored puzzles solvable and testable, including their mandatory gates and optional bonus paths.
- Add continuous movement, moving hazards, and deadline-driven fights without changing the logic chamber transition.
- Support desktop and touch input with a shared campaign and browser-local saves.
- Keep hosting simple and make the production build testable without a backend.

## Key features

- **Logic campaign:** Four-direction tilts, Dual Gravity, Echo, anchoring, limited charge, keys, pressure plates, and switchable geometry.
- **Action campaign:** Mid-flight changes, moving platforms, crushing presses, rotating blades, moving lasers, collapsing terrain, and timed escape sequences.
- **Boss encounters:** Six multi-phase machines. The Cryo Sentinel changes its arena as the ice thaws, The Singularity combines a gravitational well with a portal route, and The Gravity Core combines successive receiver phases with an evacuation.
- **Replayability:** A 28-layout daily rotation, Endless, Limited Moves, Hardcore, a custom editor, two secrets, 15 skins, 25 achievements, and browser-local records.

## Technology and architecture

Next.js and React own the shell, input, HUD, and progression. TypeScript defines level data and both simulation contracts. Phaser renders logic snapshots. Canvas 2D renders the real-time simulation. Tailwind CSS, project CSS, and Framer Motion support layout and motion. Web Audio generates the soundtrack and effects. Vitest checks rules and solutions, while Playwright exercises the production build. Vercel is the deployment target.

```mermaid
flowchart LR
    UI["Next.js shell and controls"] --> Tilt["Deterministic tilt rules"]
    UI --> Tick["Real-time 60 Hz simulation"]
    Search["State-space solver"] --> Tilt
    Tilt --> Phaser["Phaser"]
    Tick --> Canvas["Canvas 2D"]
    Tilt --> Records["Scoring and versioned browser saves"]
    Tick --> Records
```

## Engineering challenges and decisions

| Challenge | Technical solution |
| --- | --- |
| Verify solvability without maintaining a second model of the game | Search the same deterministic transition that drives rendered logic gameplay. Compare minimum clears against authored routes and test bypass attempts. |
| Coordinate simultaneous motion and opposing gravity | Resolve actor destination claims and occupancy as a group. Reject contested cells and head-on swaps before movement is committed. |
| Add action while preserving established puzzles | Introduce a separate fixed-step engine. Platform contact, segment hazards, boss goals, and countdowns advance on simulation ticks. Record timed input fixtures for replay. |
| Keep simulation and input stable across screen sizes | Fit the Phaser canvas and CSS-scale the action canvas. Map keys, swipes, and buttons to shared direction commands. |
| Keep client-only systems out of static rendering | Load Phaser dynamically and initialize storage and drawing in the browser. Cap elapsed catch-up time and update the action HUD periodically instead of on every frame. |
| Preserve progress and share challenges offline | Validate a versioned LocalStorage save, keep original-edition records archived, derive daily layouts by UTC date, and encode challenge identity in the shared URL. |
| Add repeatable challenges without impossible seeds | Select templates by mechanic tier, reflect rules and geometry together, and certify the resulting route before play. Custom layouts receive independent structural and bounded solver checks. |

The two engines reflect different gameplay contracts. In logic chambers, state changes occur in predictable steps that a solver can inspect. In action chambers, timing and continuous position are part of the challenge. Hosting serves the Next.js build while gameplay and persistence run on the client.

## Screenshots

| Campaign selection | Advanced puzzle |
| --- | --- |
| [![Campaign selection in the running application](assets/campaign-preview.png)](assets/campaign.png) | [![Dual-gravity puzzle The Interlock](assets/interlock.png)](assets/interlock.png) |
| **Real-time gameplay** | **Boss encounter** |
| [![Slipstream in motion](assets/slipstream.gif)](assets/real-time.png) | [![The Bastion boss arena](assets/bastion.png)](assets/bastion.png) |

[The Cryo Sentinel](assets/cryo-sentinel.png) · [The Singularity](assets/singularity.png) · [The Gravity Core](assets/gravity-core.png)

## Verified project metrics

| Measure | Result |
| --- | --- |
| Playable chambers | 60 across six worlds |
| Chamber breakdown | 38 logic, 14 action and escape, six bosses, two secret |
| Simulation tick rate | 60 Hz fixed step for action gameplay |
| Daily challenge fixtures | 28 in the current rotation plus ten historical layouts |
| Automated checks | 98 Vitest tests and 14 production Chromium scenarios passed |
| Browser coverage | Recorded clears for all 60 rooms plus progression, editor sharing, and phone-sized touch controls |
| Production build | Optimized Next.js build passed locally |

These figures describe the shipped content and verified tests. See the [development record](../DEVELOPMENT_STATUS.md).

## Future improvements

Verify a public Vercel deployment and test on physical devices. Observe new players to tune difficulty and accessibility. Extend timed competition with dedicated speedrun splits and a local replay and ghost library.

## Portfolio website description

GRAVIX is a TypeScript browser puzzle-platformer with 60 chambers across six worlds. It pairs a deterministic gravity engine and state-space solver with a separate 60 Hz action simulation for timed escapes and six bosses. Players can build, validate, and share custom puzzles alongside the campaign and seeded challenge modes.

## CV description

Developed GRAVIX, a 60-chamber browser puzzle-platformer using Next.js, TypeScript, Phaser, and Canvas 2D. Implemented a deterministic tilt engine, state-space solver, fixed-step action physics, and a browser-based editor with compressed share links. Validated authored room solutions in the production browser.


