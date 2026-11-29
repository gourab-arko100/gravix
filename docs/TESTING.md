# Testing

Run the lint, typecheck, unit, build, and browser commands in the README. The end-to-end suite starts its own locally built production server on port 3217.

Vitest checks solver distances, authored three-star routes, and alternate routes. It also covers mandatory gates, opposition and contacts, energy, key and crate handling, anchoring, wormholes, reversal, one-way entry, fragile stops, laser phases, Echo, and save migration.

Playwright replays every authored solution through the production UI. It verifies star persistence, title and campaign navigation, opt-in hints, settings, hazard failure and restart, phone layout, touch buttons, and swipes. The browser suite captures the title, the finale board, and a phone screenshot.

The Rift Vitest suite replays fixed-tick inputs for every action, boss, secret, and daily layout. It tests moving-platform contact, mid-flight direction changes, blades, laser duty cycles, crushing, collapse, surge destruction, boss gates, cosmetic unlocks, daily links, and save compatibility. Rift Playwright coverage drives all new rooms in the production UI and verifies sharing, secret discovery, rewards, phone controls, and the daily link.

`e2e/responsiveness.spec.ts` captures the menu at eight viewport sizes and checks that the background covers the viewport without page overflow. It exercises fullscreen, action direction replacement, key-repeat suppression, touch input, restart, and deterministic follow-up cancellation.

The expanded campaign suite solves all 18 new logic layouts and simulates 12 new action and boss recordings. Browser tests clear chambers 31–60 in sequence. Challenge Lab tests exercise seeded route witnesses, move budgets, Hardcore exhaustion, and an editor round trip. Release checks exercise settings, remapping, save transfer, result-card download, favicon, the social image route, and robots policy.
