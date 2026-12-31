# ColorWars

ColorWars is a single-player cannon duel on a 377-tile island. You command blue. Take 60% of the land or hold the larger share when the clock runs out. A tie is a draw.

## Play locally

Use Node.js 24.15 or later in the 24.x line and npm 12.1 or later in the 12.x line. Install from the lockfile with lifecycle scripts disabled.

```sh
npm run inst
npm run dev
```

Open [localhost:9000](http://localhost:9000). A match starts automatically. Each team starts with one cannon that sweeps back and forth and fires on its own. No account, ad network, or multiplayer server is needed.

## Build and play

Click or tap a blue tile and choose **Build cannon**. You can also select **Build cannon** in the toolbar or press **C** to highlight every available site, then pick one. Press **Esc** to cancel. Each new cannon starts sweeping and firing independently.

- Each cannon costs 8 troops. You can field up to 6, including your starter. Place their centers at least 3 tiles apart and leave one tile clear around flags.
- You start with 12 troops and can store 20. At normal speed each side recruits 0.45 troops per second, plus 0.02 for each percentage point of land and 0.35 per flag. Firing is free.
- Rounds cross friendly land and ricochet off the coast. The first sand or opposing tile a round touches changes color and consumes the round.
- Capturing a cannon’s tile removes that cannon. The last cannon on a team retreats to friendly ground.
- Choose **Single**, **Burst** or **Spread** with the buttons or keys **1–3**. All your cannons use that pattern for their next volley. Single fires steadily, Burst fires three in quick succession, and Spread sends five out in a fan with a longer reload.
- Press **P** or use the pause button to pause or restart. **Match settings** lets you change difficulty, match length, recruitment speed and bounce limits. Choose **Practice** to play against an idle opponent.

## Development

- Run `npm run test:colorwars` for the shot, economy, opponent, and victory tests.
- Run `npm run typecheck` to check TypeScript across the workspaces.
- Run `npm run build` to generate the static site in `static/`, then `npm run preview` to try that build locally.

[The simulation](packages/engine-lib/src/colorwars/Arena.ts) uses the OpenFront map, terrain, ownership, and seeded random utilities, with a new fixed-step ruleset. [The client](src/client/colorwars/) draws the island and sprites on canvas. The original multiplayer code remains in the repository for reference. The ColorWars entry point does not load it. The static build includes only the assets in `public/` and the imported client modules.

## Origin and license

ColorWars is an independent modification of [OpenFront](https://github.com/openfrontio/OpenFrontIO) by Cbturtle2, first modified December 31, 2026. It has its own branding, original cannon mechanics and art, and an ad-free game client.

© OpenFront and Contributors. The code is distributed under the [GNU AGPL v3 and its additional terms](LICENSE). See the [upstream credits](CREDITS.md) and [asset license](LICENSE-ASSETS). The upstream proprietary assets remain excluded from the ColorWars build.
