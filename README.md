# RaidStrats

A static raid strategy library built with Svelte 5, TypeScript, and Bun. Aion 2 is the initial game; the content model supports more games without changing the UI.

## Run locally

Requires Bun 1.4 or newer.

```sh
bun install --frozen-lockfile
bun run dev
```

Open http://localhost:3000. The server binds to localhost by default. Set `PORT` or `HOST` to change the listener. Restart after editing JSON content. Frontend edits use Bun's hot reload. Svelte components live in `src/components/` and are compiled by `bun-plugin-svelte`, registered in `bunfig.toml` for the dev server and in `scripts/build.ts` for the static build.

```sh
bun run check     # validate + typecheck + tests (what CI runs)
bun run build     # static site in dist/
bun run preview   # serve dist/ locally, as a static host would
```

## Deploy

`bun run build` validates the content and writes a fully static site to `dist/`: the bundled app, `public/` (images and icons), `library.json` (the published catalog; drafts are left out), and a `_redirects` file that sends `/` and `/games` to the home game. Upload `dist/` to any static host. No server process is needed.

- **Cloudflare Pages** (recommended: free, unlimited bandwidth): build command `bun run build`, output directory `dist`. It serves `index.html` for unknown paths and reads `_redirects`.
- **Netlify**: same settings. Also add `/* /index.html 200` to `_redirects` so deep links load the app.
- **GitHub Pages**: copy `dist/index.html` to `dist/404.html` so deep links load the app. The app redirects `/` itself.

The app decides which pages exist, so unknown URLs return status 200 and render the app's not-found page.

## Author a guide

1. Add a game to `content/games.json` with a unique lowercase `id`, a display `name`, and an optional `tagline`.
2. Copy the `content/raids/aion-2/ludra/` folder to `content/raids/<game>/<raid>/` and use it as the starting point. A raid folder holds:
   - `raid.json`: the raid's fields, with `encounters` listing encounter ids in order.
   - `encounters/<id>.json`: one file per encounter, with its strategies and phases.
   - `animations/<id>.json`: one file per mechanic animation. A phase lists the animations it shows by id, for example `"animations": ["bingo-1-movement"]`. Each animation's `id` must match its file name, and every file must be used.
3. Change the raid `id`, `gameId`, name, description, and encounters. IDs use lowercase letters, numbers, and hyphens. Raid IDs are unique within a game; encounter IDs within a raid; strategy IDs within an encounter; phase IDs within a strategy.
4. Store images in `public/assets/` and reference them as `/assets/filename.svg` (PNG, JPEG, and WebP also work). Add descriptive alternative text and a caption to every diagram.
5. Write reviewed strategies. Set the raid's `status` to `"draft"` while it is in progress: drafts show in development with a Draft badge but are left out of the production build (`bun run build`), where their pages show as not found. Set `"status": "published"` along with a `published` date in `YYYY-MM-DD` format when the guide goes live. Update each strategy's `updated` date in `YYYY-MM-DD` format when you change it.
6. Run `bun run validate`, then restart development, or rebuild and redeploy `dist/`. Invalid files report their filename and field path.

### Tags and filtering

Each game can define `tagGroups` in `content/games.json`. Each group has an `id`, a `name`, and a non-empty list of `tags` (`id`, `name`). Tag IDs must be unique across all of a game's groups. Aion 2 defines **Type** (`sanctuary`, `transcendence`, `conquest`) and **Difficulty** (`normal`, `hard`, `t1`–`t4`).

- A raid lists its tag IDs in `tags`, for example `["sanctuary", "normal", "hard"]`. Tag a raid with every difficulty it supports rather than creating one raid per difficulty.
- A strategy can list `tags` when it applies to one difficulty only, for example `["hard"]`. Strategy tags must also appear on the raid. Tagged strategies show their tag names in the strategy picker.
- A phase or attack can carry its own difficulty tags. Use `tags` when the whole mechanic only exists in that mode, for example `"tags": ["hard"]`; it shows a "Hard only" pill. Use `variants` when a shared mechanic changes in a mode, for example `"variants": [{ "tag": "hard", "text": "Only the glowing stone is safe." }]`; each shows as a labelled note under the steps or description. Both must use tags on the raid. This lets one strategy cover normal and hard mode, as in the Conquest dungeons.
- The raid library shows one row of filter chips per group. Chips in the same group are combined with OR, and different groups with AND. Filters are kept in the URL, for example `/?type=sanctuary&difficulty=hard`. Once a filter is active, untagged raids are hidden.
- Every raid needs exactly one tag from the game's first group (its type). The type starts the raid's URL, for example `/sanctuary/ludra`. A first-group tag cannot be named `assets` or `games`.
- Raids are listed in the tag order of the game's first group (for Aion 2, Type: Sanctuary, then Transcendence, then Conquest). Raids of the same type keep folder order, and untagged raids come last.

Strategies have `id`, `name`, `overview`, `reminders`, `updated`, and ordered `phases`. Each phase has `id`, `title`, `summary`, and `steps`; optional `roleNotes` contain `role` and `text`. `diagrams` can belong to a phase or to the strategy overview. See `src/types/` for all interfaces.

### Boss fight layout

A strategy can be laid out as a boss fight instead of numbered phases. This is used when it has `attacks`, or any phase with `hp` or `repeats`. See `content/raids/aion-2/ludra/encounters/rahu.json` for a full example.

- `attacks` lists the boss's basic attacks as cards. Each has `id`, `name`, `description`, and optionally `target` (e.g. `"Tank"`), `unlocksAt` (the HP % where it joins the rotation), `phase` (shows a "Phase N" pill for an attack only used in that phase) and `diagrams` for visuals.
- Phases with `"repeats": true` appear under **Repeating mechanics**. The rest appear in order under **Fight timeline**.
- `hp` is a list of boss HP windows shown as a mini HP bar: `{ "from": 66 }` is a trigger point, `{ "from": 90, "to": 80 }` a range, and `{ "from": 80, "to": 0 }` until the kill. Set `"hpApprox": true` when the timings are estimates; the label then starts with `~`.
- A timeline entry at a single trigger point lists any attacks whose `unlocksAt` matches it.

Optional references on a strategy:

```json
{
  "videos": [
    { "title": "Your reviewed walkthrough", "url": "https://www.youtube.com/watch?v=VIDEO_ID", "phaseId": "opening" }
  ],
  "boards": [
    { "title": "Your external strategy board", "url": "https://your-planner.example/board" }
  ]
}
```

Replace these placeholder URLs before publishing. `phaseId` is optional and must refer to an existing phase. References must use HTTPS. YouTube supports click-to-load playback and always retains an external link. Other videos and boards open externally. Arbitrary HTML and iframe snippets are not supported. There is no admin editor, upload endpoint, account system, or database.

## Code layout

- `src/types/`: content types. String enums such as effect tones are `as const` lists that the validators check against too.
- `src/content/`: `ContentLoader` reads raid folders, and `CatalogValidator`, using the classes in `validators/`, checks them.
- `src/server/main.ts`: the local server only. In development it serves the app with hot reload, `/library.json` built live from `content/` (drafts included), and `/assets/`. With `--dist` (`bun run preview`) it serves the static build.
- `src/fs.ts`: `SafeDirectory` (paths that can't escape a folder) and the JSON/glob helpers the loader uses.
- `src/lib/`: logic shared by the build and the app, such as routes, tags, formatting, `CatalogIndex`, and `StrategyView`. `EncounterMedia` is the encounter page's shared state (enlarged media, animation positions and choices), provided to its components through Svelte context; it mirrors an enlarged animation in the URL as `?mechanic=<id>&variation=<option>.<choice>,…` (non-default choices only). The enlarged dialog's link button copies that URL; an inline animation's copies the page URL with `#animation-<id>`. In `lib/animation/`, `FrameResolver` turns an animation into frames, `FrameTimeline` times each frame, and `AnimationPlayer` plays them.
- `scripts/`: `build` and `validate`. `scripts/gen/` holds the generators for animation JSON, one file per raid or boss: `ludra-rahu.ts` (except Feeding Time), `ludra-ketu.ts`, `ludra-colors.ts`, `ludra-zikel-lines.ts` (normal and hard mode), `arkanis.ts`, `deus.ts`, and `bargott.ts`. They share helpers in `anim.ts`. Edit the generator and rerun it (`bun run gen` runs them all) rather than editing its JSON files by hand.
- `tests/`: `bun test` suites for the app logic, content loading and validation, and the static build. Individual animations are checked by eye, not by tests.
- `notes/`: raw strategy notes.
- `src/components/`: `app/`, `library/`, `encounter/`, `animation/`, and shared `ui/` components. Each component has its own scoped styles. `src/styles.css` holds the theme, the reset, and classes shared across components.

## Routes

Each game is served on its own subdomain (e.g. `aion2.raidstrats.info`), so paths never name the game. The site's game is `siteGameId()` in `src/lib/routes.ts`.

- `/` — searchable raid library for the site's game.
- `/:type` — the library filtered to that type, e.g. `/sanctuary` → `/?type=sanctuary`.
- `/:type/:raid` — opens the raid's first encounter (raids have no page of their own), e.g. `/sanctuary/ludra`.
- `/:type/:raid/:encounter` — encounter, e.g. `/sanctuary/ludra/ludra`; `?strategy=<id>` selects a strategy; `#phase-<id>` links to a phase.
- `/games/:game[/raids/:raid[/encounters/:encounter]]` — old links; the app rewrites them to the paths above.
- `/library.json` — the full catalog (`games`, `raids`) the app loads.

Unknown strategy query values fall back to the first strategy. Missing optional media produces a text-only layout.

Inline third-party board embeds, authentication, editing, and collaboration are deferred.
