# RaidStrats

A local-first raid strategy library built with Svelte 5, TypeScript, and a Bun backend. Aion 2 is the initial game; the content model supports more games without changing the UI.

**All included raids, encounters, mechanics, and diagrams are fictional sample content.** The artwork is original SVG placeholder artwork. No actual Aion 2 strategy claims are made.

## Run locally

Requires Bun 1.4 or newer.

```sh
bun install --frozen-lockfile
bun run dev
```

Open http://localhost:3000. The server binds to localhost by default. Set `PORT` or `HOST` to change the listener. Restart after editing JSON content. Frontend edits use Bun's hot reload. Svelte components live in `src/components/` and are compiled by `bun-plugin-svelte`, registered in `bunfig.toml` for the dev server and in `scripts/build.ts` for production builds.

```sh
bun run validate
bun run typecheck
bun test
bun run build
bun start
```

The production build writes frontend assets to `dist/`. The Bun server serves them alongside the API and local images. Keep `content/`, `public/`, `src/`, dependencies, and `dist/` together; this is not a standalone static deployment.

## Author a guide

1. Add a game to `content/games.json` with a unique lowercase `id`, a display `name`, and an optional `tagline`.
2. Copy `content/raids/aion-2/glass-citadel.json` to `content/raids/<game>/<raid>.json`. It is the reusable example for phases, role notes, diagrams, and alternative strategies.
3. Change the raid `id`, `gameId`, name, description, and encounters. IDs use lowercase letters, numbers, and hyphens. Raid IDs are unique within a game; encounter IDs within a raid; strategy IDs within an encounter; phase IDs within a strategy.
4. Store images in `public/assets/` and reference them as `/assets/filename.svg` (PNG, JPEG, and WebP also work). Add descriptive alternative text and a caption to every diagram.
5. Replace sample instructions with reviewed strategies. Set `sample: false` only when the content is real. Update the strategy's `updated` date in `YYYY-MM-DD` format.
6. Run `bun run validate`, then restart development or rebuild and restart production. Invalid files report their filename and field path.

### Tags and filtering

Each game can define `tagGroups` in `content/games.json`. Each group has an `id`, a `name`, and a non-empty list of `tags` (`id`, `name`). Tag IDs must be unique across all of a game's groups. Aion 2 defines **Type** (`transcendence`, `sanctuary`, `conquest`) and **Difficulty** (`normal`, `hard`).

- A raid lists its tag IDs in `tags`, for example `["sanctuary", "normal", "hard"]`. Tag a raid with every difficulty it supports rather than creating one raid per difficulty.
- A strategy can list `tags` when it applies to one difficulty only, for example `["hard"]`. Strategy tags must also appear on the raid. Tagged strategies show their tag names in the strategy picker.
- The raid library shows one row of filter chips per group. Chips in the same group are combined with OR, and different groups with AND. Filters are kept in the URL, for example `/games/aion-2?type=sanctuary&difficulty=hard`. Once a filter is active, untagged raids are hidden.

Strategies have `id`, `name`, `overview`, `reminders`, `updated`, and ordered `phases`. Each phase has `id`, `title`, `summary`, and `steps`; optional `roleNotes` contain `role` and `text`. `diagrams` can belong to a phase or to the strategy overview. See `src/types.ts` for all interfaces.

### Boss fight layout

A strategy can be laid out as a boss fight instead of numbered phases. This is used when it has `attacks`, or any phase with `hp` or `repeats`. See `content/raids/aion-2/ludra.json` (Rahu) for a full example.

- `attacks` lists the boss's basic attacks as cards. Each has `id`, `name`, `description`, and optionally `target` (e.g. `"Tank"`), `unlocksAt` (the HP % where it joins the rotation) and `diagrams` for visuals.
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

## Routes and API

- `/` — game selection landing page. Return here to switch games.
- `/games/:game` — searchable raid library for one game, with no game dropdown.
- `/games/:game/raids/:raid` — raid overview.
- `/games/:game/raids/:raid/encounters/:encounter` — encounter; `?strategy=<id>` selects a strategy; `#phase-<id>` links to a phase.
- `GET /api/library` — full catalog (`games`, `raids`).
- `GET /api/games/:game/raids/:raid` — one raid.
- `GET /api/games/:game/raids/:raid/encounters/:encounter` — one encounter.
- `GET /api/health` — local health check.

Unknown API paths return `404` with `{ "error": { "code": "NOT_FOUND", "message": "..." } }`. Writes return `405`. Unknown strategy query values fall back to the first strategy. Missing optional media produces a text-only layout. Sample reference lists are intentionally empty until real links are supplied.

Production hosting, inline third-party board embeds, authentication, editing, and collaboration are deferred.
