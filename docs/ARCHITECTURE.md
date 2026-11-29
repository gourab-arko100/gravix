# Architecture

Next.js renders the static title shell. The chamber renderer is imported only in the client when a room opens. A Phaser scene owns one attempt. Presentation consumes deterministic step snapshots, so configured puzzle collisions do not depend on animation frame rate.

- `game/rules.ts` defines level data and the authoritative tilt transition, including collisions, trigger order, energy, and winning conditions.
- `game/solver.ts` searches reachable states using that transition. Its signature includes actor positions, gravity, objectives, charge, mechanism state, the laser beat, and recorded Echo paths. It treats ability toggles as zero-cost actions.
- `game/chamber.ts` animates steps, buffers one action, emits HUD events, and draws rooms and feedback with Phaser.
- `app/game.tsx` handles the title, campaign, input, overlays, and persistence.
- `game/save.ts` validates versioned LocalStorage data. Legacy numeric records are archived separately from the redesigned campaign.
- `game/audio.ts` synthesizes score, movement, and mechanism cues plus sector ambience after player interaction.

## The Rift action simulation

`game/action-rules.ts` advances exactly one 60 Hz step per call. Gravity, momentum, moving contacts, rotating hazards, stage receivers, the surge, and countdowns are all functions of that step. `game/action-draw.ts` renders the returned snapshot on Canvas. `app/rift.tsx` owns the animation-frame accumulator, inputs, HUD, and challenge results. The original Phaser renderer and solver still run the logic chambers.

Action input uses a single pending direction. The most recent input before a physics tick wins and is consumed once. Pause, modal overlays, and restart clear pending input. The new gravity vector acts from the pilot’s current position, with transverse damping and additional braking against a direct reversal. Logic Mode still resolves a full tilt before it accepts its latest follow-up. Reaffirming the current direction cancels that follow-up.

`game/expedition.ts` derives cosmetics and achievements from validated records and constructs UTC daily rooms from a 28-layout rotation. Legacy dates retain the original ten layouts. Daily links retain their date. A shared URL opens the challenge directly and the accompanying share text contains the sender’s local result.

## Campaign and Challenge Lab

`game/campaign.ts` connects the original campaign to the three expansion worlds and defines their sequential unlocks. `game/outer-logic.ts` and `game/outer-action.ts` hold the new layouts and input witnesses. Action fields change acceleration and damping at simulation time, and platforms can be switched by phase. The editor builds a bounded logic level, then runs the existing state-space solver on request.

`game/challenge-gen.ts` uses three tiers of curated mechanic combinations. It transforms positions and direction-dependent rules together. An Endless variant can add a reachable core found on its transformed witness. The Lab verifies the resulting route before mounting Phaser. Its best round records and local editor library are stored separately from the campaign save.
