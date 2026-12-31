# ColorWars

ColorWars is a single-player cannon duel on a 3,393-tile island. You command blue. Take 80% of the land or hold the larger share when the clock runs out. A tie is a draw.

## Play locally

Use Node.js 24.15 or later in the 24.x line and npm 12.1 or later in the 12.x line. Install from the lockfile with lifecycle scripts disabled.

```sh
npm run inst
npm run dev
```

Open [localhost:9000](http://localhost:9000). Both sides start with 10 troops and an empty battlefield. You can take your time choosing the first position. Your first deployment starts the clock and activates the opponent. No account, ad network, or multiplayer server is needed.

## Build and play

Tap a blue tile to choose a weapon, or select a weapon in the toolbar and tap a highlighted site. Keys **1–3** select a weapon, **C** toggles placement and **Esc** cancels. Every weapon fires automatically.

| Weapon    | Troops | Behavior                                                                                                                           |
| --------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Cannon    | 6      | Sweeps back and forth, firing 30 pellets a second. Good for pushing a broad front.                                                 |
| Mortar    | 8      | Lobs a shell every 1.6 seconds at the marked tile. Hover during placement to preview the landing spot and six-tile blast radius.   |
| Starburst | 9      | Shoots straight through land without changing its color. The pod bursts into 36 pellets on contact with water or any other weapon. |

- Pellets and Starburst fragments cross friendly land, ricochet off the coast, and vanish when they take their first neutral or enemy tile.
- Deploy up to six weapons, at least seven tiles apart and clear of flags. The green bar shows health. Weapons remain until an opponent captures the center tile or depletes all 100 health points. Pellet hits on the base deal 8 damage, mortar blasts deal 35 and Starburst impacts deal 40. Friendly weapons can trigger a burst without taking friendly damage. You can rebuild even after losing your last weapon.
- You can store 20 troops. At the normal recruitment rate, each side gets one troop per second and an extra 0.08 per flag. The trailing side gains 0.04 troops per second for each percentage point of territory it trails by, up to an extra 0.85 per second.
- Matches last 90 seconds by default. Press **P** or use the pause button to pause or restart. **Match settings** lets you change difficulty, length, recruitment speed and bounce limits. Choose **Practice** for an idle opponent.

## Development

- Run `npm run test:colorwars` for the shot, economy, opponent, and victory tests.
- Run `npm run typecheck` to check TypeScript across the workspaces.
- Run `npm run build` to generate the static site in `static/`, then `npm run preview` to try that build locally.

[The simulation](packages/engine-lib/src/colorwars/Arena.ts) uses the OpenFront map, terrain, ownership, and seeded random utilities, with a new fixed-step ruleset. [The client](src/client/colorwars/) draws the island and sprites on canvas. The original multiplayer code remains in the repository for reference. The ColorWars entry point does not load it. The static build includes only the assets in `public/` and the imported client modules.

## Origin and license

ColorWars is an independent modification of [OpenFront](https://github.com/openfrontio/OpenFrontIO) by Cbturtle2, first modified December 31, 2026. It has its own branding, original cannon mechanics and art, and an ad-free game client.

© OpenFront and Contributors. The code is distributed under the [GNU AGPL v3 and its additional terms](LICENSE). See the [upstream credits](CREDITS.md) and [asset license](LICENSE-ASSETS). The upstream proprietary assets remain excluded from the ColorWars build.
