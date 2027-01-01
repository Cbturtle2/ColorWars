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

Open [Art style](http://localhost:9000/?styles=1) or click the palette in the top bar to compare ten styles on all eight units. The match pauses while you preview. **Apply style** updates the battlefield and deployment cards together. The browser remembers your choice when local storage is available. Close the gallery to keep the previous style.

Choose **Structures** for weapons and buildings or **Troops** for mobile units, then select an item and click or tap blue land. Cannon starts selected. Your selection stays active until you switch. The keyboard shortcuts below work from any category.

| Key | Deployment | Troop cost |
| --- | ---------- | ---------- |
| 1   | Cannon     | 6          |
| 2   | Mortar     | 8          |
| 3   | Starburst  | 9          |
| A   | Recruiter  | 7          |
| S   | Barracks   | 10         |
| Q   | Runner     | 2          |
| W   | Bulldozer  | 6          |
| E   | Swarm      | 5          |

- Weapons automatically aim at the nearest reachable unclaimed tile, enemy tile, tower or troop. Starburst passes over land and troops until it hits a structure or water.
- Each cannon skips tiles that friendly balls are already heading toward, including after coastal bounces. When every target is covered, the cannon waits for an opening.
- Mortars choose a fresh target for each shell. The marker shows the landing spot and blast radius. The radius grows one tile per hit, from two to eight, then starts again.
- Captured tiles flip to the new color. Turn on reduced motion in your system settings to see color changes immediately.
- Build as many weapons and buildings as you can afford on friendly land, at least seven tiles apart. A health bar appears when a structure takes damage. A structure stays until an opponent captures its center tile or depletes its 100 health points.
- You can have 36 troops on the field and 20 in reserve. A Swarm uses ten field slots. Each Barracks sends out a free Runner every two seconds while space is available.
- At normal recruitment speed, you gain one troop per second plus half a troop per second for each active Recruiter. Players behind the leader gain 0.04 troops per second for each percentage point they trail by, up to an extra 0.85 per second.
- Matches last 90 seconds by default. Press **P** or **Esc** to pause, view standings or restart. **Match settings** lets you change difficulty, length, recruitment speed and bounce limits. Choose **Practice** for idle opponents.

## Development

- Run `npm run test:colorwars` to check targeting, movement, combat, recruitment, scoring and controls.
- Run `npm run typecheck` to check TypeScript across the workspaces.
- Run `npm run build` to generate the static site in `static/`, then `npm run preview` to try that build locally.

[The simulation](packages/engine-lib/src/colorwars/Arena.ts) uses the OpenFront map, terrain, ownership, and seeded random utilities, with a new fixed-step ruleset. [The client](src/client/colorwars/) projects the island, flipping tiles and projectiles in perspective. The [miniature renderer](src/client/colorwars/Miniatures.ts) builds troops, buildings and weapons from 3D geometry, shades their visible surfaces and caches poses for use on canvas. Styles change only the visuals.

The original multiplayer code remains in the repository for reference. The ColorWars entry point does not load it. The static build includes only the assets in `public/` and the imported client modules.

## Origin and license

ColorWars is an independent modification of [OpenFront](https://github.com/openfrontio/OpenFrontIO) by Cbturtle2, first modified December 31, 2026. It has its own branding, original cannon mechanics and art, and an ad-free game client.

© OpenFront and Contributors. The code is distributed under the [GNU AGPL v3 and its additional terms](LICENSE). See the [upstream credits](CREDITS.md) and [asset license](LICENSE-ASSETS). The upstream proprietary assets remain excluded from the ColorWars build.
