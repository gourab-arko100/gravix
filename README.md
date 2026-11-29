<div align="center">
  <img src="docs/assets/gravix-banner.svg" alt="GRAVIX Gravity Protocol. Deterministic puzzles and real-time gravity." width="960">
  <p>A browser puzzle-platformer with two gravity engines and 60 playable chambers.</p>
  <p>
    <img alt="Next.js" src="https://img.shields.io/badge/Next.js-App%20Router-111827?style=flat-square">
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-Strict-326EB5?style=flat-square">
    <img alt="Phaser.js" src="https://img.shields.io/badge/Phaser.js-Logic%20Rendering-6B50A3?style=flat-square">
    <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind%20CSS-Styles-087F99?style=flat-square">
    <img alt="Vercel deployment target" src="https://img.shields.io/badge/Vercel-Deployment%20Target-111827?style=flat-square">
    <img alt="Vitest" src="https://img.shields.io/badge/Vitest-Unit%20Tests-527D25?style=flat-square">
    <img alt="Playwright" src="https://img.shields.io/badge/Playwright-Browser%20Tests-28644D?style=flat-square">
    <img alt="Responsive design" src="https://img.shields.io/badge/Responsive-Keyboard%20%26%20Touch-8D457F?style=flat-square">
  </p>
  <p><strong><a href="[#live-demo](https://gravix-gks.vercel.app/)">Play GRAVIX</a></strong> · <a href="docs/PORTFOLIO.md">Engineering case study</a></p>
</div>

## Contents

- [Project overview](#project-overview) · [Live demo](#live-demo) · [Gameplay preview](#gameplay-preview) · [Key features](#key-features)
- [Technology stack](#technology-stack) · [System architecture](#system-architecture) · [Technical highlights](#technical-highlights) · [Engineering challenges and solutions](#engineering-challenges-and-solutions) · [Project structure](#project-structure)
- [Game controls](#game-controls) · [Getting started](#getting-started) · [Testing and quality assurance](#testing-and-quality-assurance) · [Deployment](#deployment)
- [Development roadmap](#development-roadmap) · [Developer](#developer) · [License and credits](#license-and-credits)

## Project overview

GRAVIX turns gravity into the primary control. Shift up, down, left, or right to steer a robot through reactor cores, interlocks, and traps. In logic chambers, a tilt resolves on a grid so players can plan several moves ahead. In The Rift’s action chambers, gravity can change in mid-flight while momentum, hazards, and deadlines continue to evolve.

The campaign spans **38 logic chambers, 14 action and escape chambers, six multi-phase bosses, and two secret chambers** across the Laboratory, Foundry, Rift, Frozen Dimension, The Void, and Gravity Core. Each engine has its own physics model and renderer. Both use the same campaign interface and versioned browser saves.

## Live demo

**[Play GRAVIX locally](#getting-started)** · **Vercel demo URL pending.** The link currently leads to local setup instructions. A public deployment URL has yet to be verified.

## Gameplay preview

Captured from the running production build. The animation shows actual player input in Slipstream.

[![Slipstream gameplay showing gravity changes, platform motion, and core collection](docs/assets/slipstream.gif)](docs/assets/real-time.png)

[View the Slipstream result screen](docs/assets/action-result.png)

| Title screen | Campaign selection |
| --- | --- |
| [![GRAVIX main menu](docs/assets/main-menu.png)](docs/assets/main-menu.png) | [![Campaign chamber selection](docs/assets/campaign-preview.png)](docs/assets/campaign.png) |
| **Advanced logic** | **Machine encounter** |
| [![The Interlock with two robots, energy cores, and a shared battery](docs/assets/interlock.png)](docs/assets/interlock.png) | [![The Bastion boss arena and phase timer](docs/assets/bastion.png)](docs/assets/bastion.png) |

| Frozen Dimension | The Void | Gravity Core |
| --- | --- | --- |
| [![The Cryo Sentinel](docs/assets/cryo-sentinel.png)](docs/assets/cryo-sentinel.png) | [![The Singularity](docs/assets/singularity.png)](docs/assets/singularity.png) | [![The Gravity Core](docs/assets/gravity-core.png)](docs/assets/gravity-core.png) |

[View a daily result in a phone viewport](docs/assets/mobile-daily.png)

## Key features

| Feature | Available in the current build |
| --- | --- |
| Four-direction gravity | Discrete tilts in logic chambers and mid-flight gravity changes in action chambers. |
| Dual Gravity | Two robots move under opposite gravity and must reach separate docks in the same settled state. |
| Gravity Echo | Replays the last path alongside a new tilt to hold a relay gate. |
| Gravity Anchoring and Budget | Anchor a marked crate in place or manage finite gravity charge with single-use batteries. |
| Interactive environments | Pressure plates, keyed gates, fragile stops, wormholes, reversal tiles, moving platforms, blades, lasers, presses, and rising containment. |
| Campaign and bosses | Sequential world progression, six phase-based encounters, and optional secrets. New action mechanics include ice, null fields, black holes, magnets, conveyors, and phase-changing platforms. |
| Challenge Lab | Seeded Endless, five-room Limited Moves, six-room Hardcore with three lives, and a click-to-place logic level editor. |
| Daily challenge and rewards | A 28-layout UTC rotation, local personal bests and streaks, 25 achievements, 15 skins, switchable trails, and two secret chambers. |
| Controls and accessibility settings | Remappable movement letters, arrow keys, swipe, on-screen directions, optional hints, high-contrast controls, reduced motion, and separate music and effects levels. |
| Local progress and sharing | Scores, settings, and cosmetics persist on the current browser origin. Results can be shared as text with a playable challenge link. |

See the [roadmap](#development-roadmap) for future work.

## Technology stack

| Technology | Role |
| --- | --- |
| Next.js App Router and React | Static page shell, menus, HUD, navigation, and production build. |
| TypeScript | Typed level data, simulation state, input, and persistence. |
| Phaser 3 | Logic chamber rendering and animation of deterministic state snapshots. |
| Canvas 2D and Web Audio | Real-time arena rendering and procedural music and effects. |
| Tailwind CSS, CSS, and Framer Motion | Responsive styling, menus, and transitions. |
| Lucide React | Interface icons. |
| LocalStorage | Versioned records, preferences, and cosmetic selection. |
| Vitest and Playwright | Rule-level and solver tests, plus browser scenarios against the production build. |
| Vercel | Deployment target for the existing Next.js project. |

## System architecture

```mermaid
flowchart TD
    Shell["Next.js and React<br/>campaign, Rift map, HUD"] --> Input["Keyboard, swipe and touch handlers"]
    Input --> Logic["Deterministic tilt transition"]
    Input --> Action["Real-time simulation<br/>fixed 60 Hz steps"]
    LogicData["Logic level catalog"] --> Logic
    LogicData --> Solver["Offline state-space solver"]
    Solver -->|"calls the same transition"| Logic
    ActionData["Action level catalog and UTC daily selection"] --> Action
    Logic -->|"step snapshots"| Phaser["Phaser logic renderer<br/>browser-only import"]
    Action -->|"simulation state"| Canvas["Canvas 2D action renderer"]
    Logic --> Result["Completion and scoring"]
    Action --> Result
    Result --> Storage["Versioned LocalStorage<br/>best times, shifts, stars, preferences"]
    Storage --> Shell
```

## Technical highlights

- **A single source of truth for logic.** The tilt transition advances actors in cell-sized steps. It resolves movement chains, rejects competing destination claims and swaps, then evaluates contacts and objectives. Phaser consumes the resulting snapshots.
- **Minimum-tilt search.** The solver deduplicates states by actor positions, gravity, objective masks, charge, mechanism state, laser phase, and Echo data. Anchoring and arming Echo have zero tilt cost. Tests compare minimum clears with authored three-star routes.
- **Fixed-timestep action.** The animation loop accumulates elapsed time and feeds the simulation 60 Hz steps. The action engine integrates velocity, resolves axis-aligned platform contacts and moving presses, measures distance to hazard segments, and advances deadlines and boss phases on simulation ticks.
- **Data-driven rooms.** Logic and action catalogs declare geometry, objectives, hazards, and solutions. Logic rooms store action sequences. Real-time rooms store directions indexed by simulation tick, which makes complex sequences reproducible in tests.
- **Certified challenge generation.** A seed selects a room from an escalating mechanic tier and reflects its geometry and commands together. Endless can add a mandatory core on the witnessed route. Limited Moves uses a certified shift budget, and each generated chamber is replay-validated before it opens.
- **Custom rooms and share links.** The editor compiles a bounded grid into the existing logic schema, reports structural errors, and can run a 25,000-state solvability search. Custom layouts can be playtested, saved locally, exported as JSON, or compressed into a share link.
- **Client performance decisions.** Phaser loads on demand when a logic chamber opens. Phaser FIT and a CSS-scaled action canvas maintain consistent simulation coordinates across viewport sizes. The action loop clamps catch-up time and samples the HUD during a run, with immediate updates for changes such as phase transitions. The renderer also respects reduced-motion preferences for particles.
- **Browser persistence.** The save reader validates records and preserves previous-edition results separately. Optional newer settings have defaults, so the Rift expansion can read existing saves.

## Engineering challenges and solutions

| Challenge | Approach |
| --- | --- |
| Unsolvable layouts or accidental shortcuts | Run the production rule function in the solver, compare shortest paths with authored routes, and use negative cases for mandatory gates, wormholes, and anchoring. |
| Consistent motion for multiple actors | Resolve all cell claims before advancing logic actors. In action rooms, use fixed steps and cap velocity independently of render cadence. |
| Getting a test route to match the playable game | Replay the same commands via browser input against the optimized build. Headless runs cover both engines and the transition between them. |
| Next.js and browser-only APIs | Import Phaser in a client effect. Initialize Canvas, browser storage, and Web Audio on the client. Clean up scene instances and animation callbacks when leaving an attempt. |
| Desktop and mobile controls | Translate keys, swipe gestures, and directional buttons into the same commands. Keep world coordinates independent of display size. |
| Hosting without a persistent backend | Save on the browser origin, derive daily layouts from UTC dates, and encode challenge identity in links. |

## Project structure

```text
app/
  page.tsx               Next.js entry point
  game.tsx               Menus, logic controls, progression and shared saves
  rift.tsx               Rift map, action loop, input and results
  challenge-lab.tsx      Seeded challenge modes, editor and playtesting
  save-tools.tsx         Save transfer and confirmed reset
  style.css              Responsive presentation
game/
  rules.ts, solver.ts    Logic transition and solvability search
  chamber.ts             Phaser logic rendering
  action-rules.ts        Real-time motion, hazards and phase objectives
  action-draw.ts         Canvas arena, effects and pilot rendering
  levels.ts              Laboratory and Foundry catalog
  rift-logic.ts          Rift logic catalog
  action-levels.ts       Action, boss and secret room catalog
  expedition.ts          Daily layouts, achievements, skins and share links
  campaign.ts            Six-world campaign and mission ordering
  outer-logic.ts         Frozen Dimension, Void and Gravity Core logic chambers
  outer-action.ts        Additional timed chambers and bosses
  challenge-gen.ts       Seeded layouts and route verification
  custom-level.ts        Editor schema, structural checks and compressed share codes
  save.ts, audio.ts      Versioned records and procedural audio
  *.test.ts              Solver, simulation and progression tests
e2e/
  game.spec.ts           Original campaign browser coverage
  rift.spec.ts           Rift, daily, mobile and reward coverage
docs/
  assets/                Original banner and production browser captures
  PORTFOLIO.md            Portfolio case study and CV copy
```

Read the [architecture notes](docs/ARCHITECTURE.md) and [level format](docs/LEVELS.md) to extend either engine.

## Game controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Change gravity | Arrow keys or WASD | Swipe in a direction or tap a directional button |
| Anchor a crate or arm Echo | Space or E in supported logic chambers | Tap the matching ability button |
| Pause or resume | Escape | Tap the pause or resume control |
| Restart | R | Tap Restart or Retry |
| Toggle sound | M or Settings | Settings |
| Fullscreen | F in logic chambers where supported | Fullscreen control in logic chambers where supported |

**Logic Mode** resolves a full tilt before the next move. **Action Mode** accepts a new direction on the next physics step, even in mid-air. The first action-room input starts the clock. The title screen also supports fullscreen through its toolbar or F.

## Getting started

**Prerequisites:** Node.js 22.x and npm. The public project repository URL is pending. If you have a repository URL, set `GRAVIX_REPOSITORY_URL` to it before cloning. If you already have the source folder, start with `npm ci` from that folder.

```bash
git clone "$GRAVIX_REPOSITORY_URL" gravix
cd gravix
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Choose **Play** for the tutorials, **Campaign** to browse the worlds, **The Rift** for daily play and rewards, or **Challenge Lab** for additional modes and the editor.

For a local production run:

```bash
npm run build
npm run start
```

## Testing and quality assurance

```bash
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The Playwright suite starts a local production server on port 3217. The release candidate passed **98 Vitest checks and 14 Chromium scenarios**, plus lint, strict TypeScript checks, and the optimized Next.js build. Browser scenarios cleared all 60 chambers and checked save restoration, action-to-logic transitions, secret unlocks, result sharing, and daily play in a phone viewport.

Unit tests validate fixed-tick action recordings, both daily rotations, challenges, collisions, and progression. Logic tests run authored solutions through the actual transition, check required objectives, and use state-space search to establish minimum clears. See [test coverage](docs/TESTING.md) and the [verification record](DEVELOPMENT_STATUS.md).

## Deployment

1. Push the project to a GitHub repository you control.
2. Import it in Vercel and select the **Next.js** preset. Set the root directory to the folder containing `package.json`.
3. Deploy with the default build settings, then open the generated URL and verify the campaign, Rift, and a shared challenge link.

The game requires no separate backend, authentication, database, paid API, or environment variables. The production build has been verified locally. [Vercel Git deployment guide](https://vercel.com/docs/git)

Verify the Open Graph and Twitter image URLs on the deployed domain. Next.js uses a localhost metadata fallback for the local build. [Next.js metadata files](https://nextjs.org/docs/app/api-reference/file-conventions/metadata)

## Development roadmap

| Status | Scope |
| --- | --- |
| Completed | Six worlds, 60 chambers, six bosses, solver validation, local progression, daily rotation, three Challenge Lab modes, and the logic editor. |
| In progress | Release preparation and verification. Public deployment and human playtesting remain open. |
| Planned | Dedicated speedrun splits, local replay and ghost racing, and additional campaign balancing. |

See [development status](DEVELOPMENT_STATUS.md) for current scope and historical milestones.

## Developer

**Gourab Krishna Saha**  
[Portfolio](https://portfolio-gks-10.vercel.app/) · [GitHub](https://github.com/gourab-arko100) · [LinkedIn](https://www.linkedin.com/in/gourab-krishna-saha/)

## License and credits

A software license has yet to be selected. The game artwork, banner, and procedural audio are original to GRAVIX. Lucide supplies the interface icons. Dependencies retain their own licenses, and Shields.io renders the README badges. See [asset and library credits](docs/CREDITS.md).


