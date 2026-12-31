# ColorWars

ColorWars is a local territory game for you and one to seven computer opponents. You command blue. Take 80% of the land or hold the largest share when the clock runs out. A tie is a draw.

## Play locally

Use Node.js 24.15 or later in the 24.x line and npm 12.1 or later in the 12.x line. Install from the lockfile with lifecycle scripts disabled.

```sh
npm run inst
npm run dev
```

Open [localhost:9000](http://localhost:9000). The default match is a duel. Open **Match settings**, choose **2–8 players** (including you), then select **New match**. The island grows from 3,393 land tiles for two players to 13,572 for eight, giving each player about 1,700 starting tiles. The settings show the land count before you start. All players start with 10 troops and an empty battlefield. You can take your time choosing the first position. Your first deployment starts the clock and activates the computer opponents. No account, ad network, or multiplayer server is needed.

## Build and play

Select a weapon in the toolbar or with keys **1–3**, then click or tap blue land to deploy it immediately. Cannon starts selected. Your selection stays active until you switch. Every weapon fires automatically.

| Weapon    | Troops |
| --------- | ------ |
| Cannon    | 6      |
| Mortar    | 8      |
| Starburst | 9      |

- Captured tiles flip to the new color. Turn on reduced motion in your system settings to see color changes immediately.
- Deploy up to six weapons, at least seven tiles apart. The green bar shows health. Weapons remain until an opponent captures the center tile or depletes all 100 health points. You can rebuild as long as you still have land and enough troops.
- You can store 20 troops. At the normal recruitment rate, each player gets one troop per second. Players behind the leader gain 0.04 troops per second for each percentage point they trail by, up to an extra 0.85 per second.
- Matches last 90 seconds by default. Press **P** or **Esc** to pause, view standings or restart. **Match settings** lets you change difficulty, length, recruitment speed and bounce limits. Choose **Practice** for idle opponents.

## Development

- Run `npm run test:colorwars` for the shot, economy, opponent, and victory tests.
- Run `npm run typecheck` to check TypeScript across the workspaces.
- Run `npm run build` to generate the static site in `static/`, then `npm run preview` to try that build locally.

[The simulation](packages/engine-lib/src/colorwars/Arena.ts) uses the OpenFront map, terrain, ownership, and seeded random utilities, with a new fixed-step ruleset. [The client](src/client/colorwars/) draws the island and sprites on canvas. The original multiplayer code remains in the repository for reference. The ColorWars entry point does not load it. The static build includes only the assets in `public/` and the imported client modules.

## Origin and license

ColorWars is an independent modification of [OpenFront](https://github.com/openfrontio/OpenFrontIO) by Cbturtle2, first modified December 31, 2026. It has its own branding, original cannon mechanics and art, and an ad-free game client.

© OpenFront and Contributors. The code is distributed under the [GNU AGPL v3 and its additional terms](LICENSE). See the [upstream credits](CREDITS.md) and [asset license](LICENSE-ASSETS). The upstream proprietary assets remain excluded from the ColorWars build.
