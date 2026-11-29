# Level format

`game/levels.ts` defines authored chambers on a 14 × 8 board using zero-based [column, row] coordinates. Edges are solid. Every level has a stable save ID, a sector, two optional hint steps, a spawn, a dock, solid walls, mandatory reactor cores, and a recorded three-star route. Use amber bonuses for alternate paths and give a new layout a new ID if it replaces an existing scored puzzle.

## Mechanics

- The lead pilot and crates follow selected gravity. The second pilot follows its inverse. All move simultaneously one cell at a time until settled. Shared destination claims and head-on swaps are blocked.
- A key unlocks its matching door. Each circuit latches only when crates occupy every plate simultaneously. A marked crate can be anchored in place.
- A tilt spends one charge in a budget level. Each battery restores two once. The last charge can clear a room if the pilot docks immediately after that tilt.
- A wormhole preserves travel direction and can move each actor at most once per tilt. Reversal tiles invert a launch starting on them. One-way grilles restrict the direction of entry.
- Fragile walls stop actors for the current tilt and disappear before the next one. Active laser cells are dangerous throughout the selected beat. The beat advances when the next tilt settles.
- Echo stores the lead pilot’s previous path. Arm it and tilt to replay that path alongside the new move. The ghost holds its last position until the tilt finishes, then disappears. Its blue plate keeps linked doors open while occupied and records required relay activation for the dock.
- Every core, circuit, key, and applicable Echo relay is required before docking. Dual levels require both matching docks occupied at the end of the same tilt.

## Scoring and validation

U, R, D, and L in a recorded solution tilt gravity. A toggles the anchor. E arms or cancels Echo. The last two actions are free. One star comes from clearing, another from matching par, and a third from recovering every amber bonus. Par counts tilts in the authored three-star route.

Add the minimum clear distance to the solver test when adding a room. The test also checks the maximum-score route and tests routes that miss optional objectives. Use the production Playwright campaign to replay the recorded commands and verify that interaction, animation, and state reporting deliver the same outcomes.

## Real-time rooms

The action catalog is in `game/action-levels.ts`. The board uses 840 × 480 world units. The first direction starts the attempt, then each entry in `route` specifies the simulation tick before a direction is applied. Boss stage goals accept the pilot unless the stage defines an orb. In that case the pilot and orb share the gravity direction and only the orb can trigger the receiver.

Platform collapse delays and star par use 60 Hz ticks. Stage deadlines, overall deadlines, laser periods, and the surge start use seconds. Verify that all required goals are reachable, the recorded clear earns the time star, and the route has enough timing margin to reproduce with real input. Tests execute the exact fixture in the simulation and send the recorded directions to the production browser.
