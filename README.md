# ColorWars

ColorWars is a single-player cannon duel on a 377-tile island. You command blue. Take 60% of the land or hold the larger share when the clock runs out. A tie is a draw.

## Play locally

Use Node.js 24.15 or later in the 24.x line and npm 12.1 or later in the 12.x line. Install from the lockfile with lifecycle scripts disabled.

```sh
npm run inst
npm run dev
```

Open [localhost:9000](http://localhost:9000). The game runs in your browser. The first shot starts the clock. No account, ad network, or multiplayer server is needed.

The opening aim is a bank shot. Press **Space** to see it bounce off the northern shore and take a sand tile. For a quiet test, open **Match settings**, choose **Practice**, and start a new match. The settings also control difficulty, match length, recruitment speed, and the maximum number of bounces for both sides.

## Rules

- Rounds cross friendly land. The first neutral or opposing tile they touch changes color and consumes the round.
- At the coast, rounds reflect off the face they hit. The dotted path shows the projected route. Gold dots mark rebounds. An × marks a shot that would exhaust its bounce allowance. Captures in flight can change the route of a later round.
- A cannon whose tile is captured moves to friendly ground. The attacker keeps the captured tile.
- You start with 12 troops and can store 20. Each projectile costs one troop. At normal speed each side recruits 0.45 troops per second, plus 0.02 for each percentage point of land and 0.35 per flag.
- **Single** fires one round. **Burst** sends three down the same line, and **Spread** fires five in a fan.

| Action                | Control                                                                   |
| --------------------- | ------------------------------------------------------------------------- |
| Aim                   | Move the pointer or use the arrow keys. Hold Shift for fine adjustment.   |
| Shoot                 | Click, hold, press Space, or use Fire. On touchscreens, drag and release. |
| Change firing pattern | Select a button or press 1, 2, or 3.                                      |
| Pause or restart      | Press P or use the pause button.                                          |

## Development

- Run `npm run test:colorwars` for the shot, economy, opponent, and victory tests.
- Run `npm run typecheck` to check TypeScript across the workspaces.
- Run `npm run build` to generate the static site in `static/`, then `npm run preview` to try that build locally.

[The simulation](packages/engine-lib/src/colorwars/Arena.ts) uses the OpenFront map, terrain, ownership, and seeded random utilities, with a new fixed-step ruleset. [The client](src/client/colorwars/) draws the island and sprites on canvas. The original multiplayer code remains in the repository for reference. The ColorWars entry point does not load it. The static build includes only the assets in `public/` and the imported client modules.

## Origin and license

ColorWars is an independent modification of [OpenFront](https://github.com/openfrontio/OpenFrontIO) by Cbturtle2, first modified December 31, 2026. It has its own branding, original cannon mechanics and art, and an ad-free game client.

© OpenFront and Contributors. The code is distributed under the [GNU AGPL v3 and its additional terms](LICENSE). See the [upstream credits](CREDITS.md) and [asset license](LICENSE-ASSETS). The upstream proprietary assets remain excluded from the ColorWars build.
