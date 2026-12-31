import fs from "node:fs";
import path from "node:path";
import { defineConfig, type UserConfig } from "vite";
import { configDefaults } from "vitest/config";

const clientForksTests = [
  "tests/client/ApexNavigation.test.ts",
  "tests/client/AppleSignIn.test.ts",
  "tests/client/Auth.desktopLogin.test.ts",
  "tests/client/Auth.steamOpenId.test.ts",
  "tests/client/ClientEnvStatic.test.ts",
  "tests/client/ClientGameRunnerMessages.test.ts",
  "tests/client/ColourSetOfferHook.test.ts",
  "tests/client/CosmeticPackPurchase.test.ts",
  "tests/client/CosmeticPurchaseDebt.test.ts",
  "tests/client/CosmeticPurchaseInPlace.test.ts",
  "tests/client/CreatorCodePanel.test.ts",
  "tests/client/HashedEmail.test.ts",
  "tests/client/InlineCheckout.test.ts",
  "tests/client/MainInitialize.test.ts",
  "tests/client/Matchmaking.test.ts",
  "tests/client/Platform.test.ts",
  // Mocks Utils (translateText) for <purchase-button>, which other client
  // files load too: in a vmThreads worker it could get a PurchaseButton
  // another file evaluated with the real translateText.
  "tests/client/PurchaseButtonEndScreen.test.ts",
  "tests/client/ServerList.test.ts",
  "tests/client/ShareLinks.test.ts",
  "tests/client/TransportConnectionRefused.test.ts",
  "tests/client/TransportPoolRedirect.test.ts",
  "tests/client/TransportReconnect.test.ts",
  "tests/client/TransportTurnstileFallback.test.ts",
  "tests/client/UsernameBareClaim.test.ts",
  "tests/client/UsernameClaimPrefill.test.ts",
  "tests/client/graphics/layers/WinModal.test.ts",
  "tests/client/poki/PokiSDK.test.ts",
];

// Percent of en.json's strings each language file translates, keyed by
// language code. The modal can't measure this itself: it only fetches the
// language the player picks.
function langCoverage(langDir: string): Record<string, number> {
  const flatten = (
    obj: object,
    prefix = "",
    out = new Map<string, unknown>(),
  ) => {
    for (const [key, value] of Object.entries(obj)) {
      const full = prefix ? `${prefix}.${key}` : key;
      if (value !== null && typeof value === "object")
        flatten(value, full, out);
      else out.set(full, value);
    }
    return out;
  };
  const read = (file: string) =>
    flatten(JSON.parse(fs.readFileSync(path.join(langDir, file), "utf8")));
  const englishKeys = [...read("en.json").keys()];
  const coverage: Record<string, number> = {};
  for (const file of fs.readdirSync(langDir)) {
    if (
      !file.endsWith(".json") ||
      file === "en.json" ||
      file === "metadata.json"
    )
      continue;
    const lang = read(file);
    const translated = englishKeys.filter((key) => {
      const value = lang.get(key);
      return typeof value === "string" && value !== "";
    }).length;
    coverage[file.slice(0, -".json".length)] = Math.floor(
      (100 * translated) / englishKeys.length,
    );
  }
  return coverage;
}

// ColorWars is a single-player game. Only public/ and the imported client
// graph belong in a build. The upstream CDN, app shell and ad SDKs stay out.
export default defineConfig((): UserConfig => {
  const resourcesDir = path.resolve("resources");
  return {
    test: {
      globals: true,
      setupFiles: "./tests/setup.ts",
      // Node 25 turned Web Storage on by default, where `localStorage` is a
      // built-in global that evaluates to undefined unless --localstorage-file
      // is passed. It shadows the jsdom localStorage vitest installs, so every
      // test touching UserSettings dies on "Cannot read properties of
      // undefined (reading 'getItem')". Turn Node's own Web Storage off in the
      // test workers so jsdom always provides it. No-op on Node 24, which keeps
      // Web Storage behind a flag.
      execArgv: ["--no-experimental-webstorage"],
      // Git worktrees live inside the repo, so their tests match the default
      // glob and run against that worktree's own (often stale) source and
      // node_modules. Anyone with a worktree checked out sees failures that
      // have nothing to do with their branch.
      // Spread the defaults rather than restating them: setting `exclude`
      // replaces vitest's built-in list, and hand-copying a subset silently
      // drops the dot-directory pattern (.git, .cache, .output, ...) --
      // reintroducing the same stray-file problem this is here to fix.
      exclude: [
        ...configDefaults.exclude,
        "**/.worktrees/**",
        "**/.claude/worktrees/**",
      ],
      // Starting jsdom costs every file ~0.5s, more than many of them spend
      // running tests, so only the client tests get it. A test elsewhere that
      // needs a DOM opts in with a `// @vitest-environment jsdom` first line.
      // vmThreads keeps jsdom loaded across files instead of importing it again
      // in a fresh process for each one. Its window is the real jsdom window,
      // though, whose location, top and window can't be redefined and whose
      // crypto has no subtle, so tests that need those stay on the default pool.
      projects: [
        {
          extends: true,
          test: {
            name: "client",
            environment: "jsdom",
            pool: "vmThreads",
            include: ["tests/client/**/*.test.ts"],
            exclude: clientForksTests,
          },
        },
        {
          extends: true,
          test: {
            name: "client-forks",
            environment: "jsdom",
            include: clientForksTests,
          },
        },
        {
          extends: true,
          test: {
            name: "node",
            environment: "node",
            exclude: ["tests/client/**", "tests/perf/**"],
          },
        },
        {
          extends: true,
          test: {
            name: "perf",
            environment: "node",
            include: ["tests/perf/**/*.test.ts"],
          },
        },
      ],
    },
    resolve: { tsconfigPaths: true },
    server: {
      host: "127.0.0.1",
      port: 9000,
      strictPort: true,
      open: process.env.SKIP_BROWSER_OPEN !== "true",
      fs: {
        deny: [
          ".env",
          ".env.*",
          "**/*.{crt,pem}",
          "**/.git/**",
          "**/.colorwars-local/**",
          "**/proprietary/**",
        ],
      },
    },
    define: {
      __ASSET_MANIFEST__: "{}",
      __LANG_COVERAGE__: JSON.stringify(
        langCoverage(path.join(resourcesDir, "lang")),
      ),
      "process.env.WEBSOCKET_URL": JSON.stringify("localhost:3000"),
      "process.env.GAME_ENV": JSON.stringify("dev"),
      "process.env.API_DOMAIN": JSON.stringify(""),
    },
    build: { outDir: "static" },
  };
});
