# ColorWars

ColorWars is a local territory game for you and one to seven computer opponents. You command blue. Control **90%** of the land to win. Overtime begins after **1:30** by default. The target then falls one percentage point every three seconds, down to 1%. A tie for first keeps the game going until one player leads and meets the target.

## Play locally

Use Node.js 24.15 or later in the 24.x line and npm 12.1 or later in the 12.x line. Install from the lockfile with lifecycle scripts disabled.

```sh
npm run inst
npm run dev
```

Open [localhost:9000](http://localhost:9000). The default match is a duel on a random island. No account, ad network, or multiplayer server is needed.

## Islands

In **Match settings**, select **2–8 players** including yourself. Shuffle the preview or choose a map. **New match** uses the exact coastline and starting regions shown in the preview. Land scales with player count, giving each player about 1,700 starting tiles in one connected territory.

- **Lagoon** has two routes around a central lake.
- **Crossroads** connects four lobes around a central junction.
- **Twin Bays** has a narrow pass between opposing shores.
- **Rapids** has several crossings over a winding river.
- **Classic** keeps the original stepped coastline.

## Build and play

Choose a card or press its key, then click or tap blue land. The Cannon starts selected. Your selection stays active until you switch. Both sides start with 10 energy and an empty board. Your first build starts the clock and activates the computer opponents.

| Key | Structure | Energy |
| --- | --------- | ------ |
| 1   | Cannon    | 6      |
| 2   | Mortar    | 8      |
| 3   | Starburst | 9      |
| 4   | Shotgun   | 8      |
| 5   | Generator | 7      |

- Cannons and Shotguns automatically sweep toward nearby contested land or enemy structures. Each shot varies slightly. Place a Cannon farther back for longer ricochets or near the front for quicker captures.
- A Cannon fires up to 12 balls per second. They travel 18 tiles per second across friendly territory, bounce off the coast and disappear after capturing one tile. If a friendly ball is already headed for the same tile, the gun tries nearby angles.
- Starburst launches every 3.6 seconds, passes over land and splits into 20 balls when it hits a structure or water. A direct hit deals 24 damage.
- The Shotgun fires five pellets in a fan at one fifth the Cannon’s firing rate. Each pellet does 16 damage to weapons and 8 to Generators. A Cannon pellet does 8 damage.
- Mortars fire every four seconds. The marker aims up to two tiles past the nearest front, stopping at friendly land or water. A directly targeted structure stays in the center. Blast radius grows one tile per impact from two to five, then resets.
- Captured tiles flip to the new color. Turn on reduced motion in your system settings to see color changes immediately.
- Build as many structures as you can afford on friendly land, at least seven tiles apart. Each stays until an opponent captures its center tile or depletes its 100 health points.
- Energy builds up to 100. At the standard rate you gain 1 energy per second. Generators add 0.5 times the square root of the number active. One adds 0.5 per second and four add 1 per second in total. Players behind the leader gain another 0.04 per second for each percentage point they trail by, up to an extra 0.85 per second.
- Press **P** or **Esc** to pause, view standings or restart. **Match settings** lets you change difficulty, overtime start, energy rate and bounce limits. Choose **Practice** for idle opponents.

## Art styles

Click the palette in the top bar to preview the **Sorbet** or **Moonlight** clay interface. Choose **Original** for the previous navy interface. Sorbet is the default.

Pick any of the ten sets of hand-shaped 3D clay models independently. **Space Age** is the default. The other sets are Soft Clay, Dino Park, Sugar Rush, Coral Reef, Flower Patch, Windup Toys, Spooky Hollow, Storybook and Snow Day.

Each set has its own Cannon, Mortar, Starburst, Shotgun and Generator. The match pauses while you preview. **Apply style** updates the battlefield and build cards together. The browser remembers your choice when local storage is available. Close the gallery to keep the previous style.

## Development

- Run `npm run test:colorwars` to check map generation, targeting, combat, energy, overtime, models and controls.
- Run `npm run typecheck` to check TypeScript across the workspaces.
- Run `npm run build` to generate the static site in `static/`, then `npm run preview` to try that build locally.

[The simulation](packages/engine-lib/src/colorwars/Arena.ts) uses the OpenFront map, terrain, ownership, and seeded random utilities, with a new fixed-step ruleset. [The client](src/client/colorwars/) projects the island, flipping tiles and projectiles in perspective. The [miniature renderer](src/client/colorwars/Miniatures.ts) builds weapons and Generators from 3D geometry, shades their visible surfaces and caches poses for use on canvas. Styles change only the visuals.

For five to eight players, a [background worker](src/client/colorwars/ClaySheets.worker.ts) renders the clay poses in every team color. The board also reuses animated tile frames. The simulation checks cached shot paths against ownership changes before assigning new targets. Firing rates, collisions and build rules stay the same at every player count.

The original multiplayer code remains in the repository for reference. The ColorWars entry point does not load it. The static build includes only the assets in `public/` and the imported client modules.

## Origin and license

ColorWars is an independent modification of [OpenFront](https://github.com/openfrontio/OpenFrontIO) by Cbturtle2, first modified December 31, 2026. It has its own branding, original cannon mechanics and art, and an ad-free game client.

© OpenFront and Contributors. The code is distributed under the [GNU AGPL v3 and its additional terms](LICENSE). See the [upstream credits](CREDITS.md) and [asset license](LICENSE-ASSETS). The upstream proprietary assets remain excluded from the ColorWars build.
