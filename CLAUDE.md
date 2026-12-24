# Crooked Sink website

Band website for Crooked Sink: plain HTML/CSS/JS served by [TrailBase](https://trailbase.io) (Rust + SQLite, one
container). The band edits all content in the TrailBase admin UI, so everything a visitor sees comes from tables, not
from code. Runs on a Synology NAS behind the DSM reverse proxy; `README.md` has the user-facing setup.

## General Rules

- Move all embedded SVGs to files in site/img/

## Layout
- `site/`: the static front end, served as TrailBase's `PUBLIC_DIR`. One HTML file per page, `assets/app.js` fills
  them from the record APIs, `assets/style.css`, placeholder images in `img/`, self-hosted font in `assets/fonts/`.
- `seed/migrations/`: SQL schema and sample content. `seed/config.textproto`: record APIs and their ACLs.
- `scripts/entrypoint.sh`: installs the seed into the depot volume, starts TrailBase, creates the admin on first start.
- `scripts/deploy.sh` / `scripts/pull-from-nas.sh`: push the site to / copy the live data from the NAS (`scripts/nas.sh`
  holds the shared settings and the `on_nas` helper).
- `data/`: the local TrailBase depot (database, uploads, config, secrets). Git-ignored, never commit or read it into
  output. `data.before-pull/` is the previous local depot after a pull; same rules.

## Commands
- Use `podman` (`docker` is a symlink to it); `docker compose` runs through the external compose provider.
- Run locally: `cp .env.example .env` (once), then `docker compose up -d --build --wait`. Site on
  `PORT` (14000 locally, set in `.env`; the compose default 4000 is for the NAS, whose reverse proxy points there),
  admin on `/_/admin/`.
- The container name `crookedsink` may already be taken by another checkout. To test without touching it, add a
  compose override that sets another `container_name` and run with another `PORT`; `down` it afterwards.
- `./scripts/deploy.sh` and `./scripts/pull-from-nas.sh` act on the live NAS (`ssh nas`). Never run them unless the user
  asks for it in this session.

## TrailBase rules
- Schema changes are new files in `seed/migrations/`: `U<version>__name.sql`, with a version higher than the highest
  existing one (the existing files are `U1800000001`, `U1800000002`, so the next is `U1800000003`). Never edit or
  rename a migration that has already run: TrailBase runs each version once, so the change never reaches the NAS
  database and can be rejected as divergent. Migrations run on container start.
- Tables are `STRICT`, with `NOT NULL DEFAULT ''` for optional text so the admin UI and JS never see `NULL`.
- File columns (photos, audio, images) are `TEXT CHECK (jsonschema('std.FileUpload', col))`; the front end reads
  them via `/api/records/v1/<api>/<id>/file/<col>`.
- Every table the front end reads needs a record API in `seed/config.textproto`. Visitors get `acl_world: [READ]` for
  content and `[CREATE]` only for what they submit (`bookings`, `poll_votes`). Never give the world `UPDATE`/`DELETE`
  or read access to submitted data. The world has no other rights; everything else needs the admin login.
- `config.textproto` is only copied into the depot on first start. Changes to it must also be made by hand in the
  depot on the NAS (`/volume1/docker/crookedsink/data/config.textproto`); say so when you change it.
- Validate in SQL, not only in the form: length `CHECK`s, enum `CHECK`s, and the honeypot column (`website = ''`).
  TrailBase has no API rate limit.
- SQLite forbids `strftime('now')` in `CHECK`: use a `BEFORE INSERT` trigger with `RAISE(ABORT, ...)`.
- TrailBase cannot expose aggregate views: keep counts in a table maintained by a trigger (see `poll_tally`).
- No cron and no outgoing mail without WASM components: bookings are read in the admin.
- Static files are served unconditionally (no 404 per setting): hide pages in JS and add `noindex` (see Shows).
- Record API queries: `?limit=200`, `&order=position` / `&order=-month`, `&filter[col]=value`. The response is
  `{ records: [...] }`.

## Front end rules
- No framework, no build step, no npm. Keep it that way; budget under 100 KB per page excluding photos and audio.
- All content from the database goes through `esc()` before it lands in HTML, and links through `url()` (allows only
  `http(s)://` and `/` paths). Use `textContent` for plain text.
- Use the helpers in `app.js` (`list`, `ordered`, `get`/`records`, `post`, `file`, `placeholder`, `upcoming`) instead of
  new `fetch` calls. Each page is a function in `pages`, chosen by `<body data-page>`.
- Rows without an upload fall back to `placeholder(kind, i)`; add the SVGs and update `PLACEHOLDERS` together.
  Members first fall back to the portrait in `PORTRAITS` (`img/member-<name>.jpg`), matched on the member's name.
- Every page carries the same `<head>` block (no build step to share it): change all five pages together, but keep
  each page's own `<title>` and `<meta name="description">`.
- Styling goes in `style.css` (CSS custom properties in `:root`), not inline styles, except values computed in JS.
- Colours live only in `:root` of `style.css`: `--accent*` (green) is the main colour, `--alt*` (red) the sparse second
  one. `app.js` derives `theme-color` from `--bg`. Images in `img/` cannot read these, so recolour them by hand.
- `img/crooked-sink.svg` is the single source of the title artwork, on a transparent background: the home title, the
  dimmed backdrop (`#only-scene`), the water shimmer (`#only-water`) and the header logo (`<use>` of `#wordmark`). Keep
  those ids. The "Nice girls don’t play this loud" line is part of the image, not of the `settings` table.
- Motion only inside `@media (prefers-reduced-motion: no-preference)`, and JS motion checks `reduced`. Content must be
  fully visible without animation.
- Accessibility: real HTML elements, labels on every input, visible focus, WCAG AA contrast (the computed ratios are
  in the header of `style.css`; recheck them when changing colours). Mobile first; check 390 px and 1280 px wide.
- Third-party content only in iframes (Spotify, OpenStreetMap, Calendly, YouTube via `youtube-nocookie.com`). No
  third-party scripts, fonts or trackers.

## Verifying a change
1. Run the stack (see Commands) and wait for `healthy`.
2. `curl` the changed pages and the record APIs they use (`/api/records/v1/<api>`): expect 200, and 403 for anything
   visitors should not read.
3. Load the changed pages in a browser and check the console for errors, with and without reduced motion.
4. For schema changes: start from an empty `data/` copy as well as the existing one, so both first start and upgrade
   work.

## Never commit
`.env`, `data/`, `data.before-pull/`, or real passwords, phone numbers or emails beyond what the site publishes. The
image is built on each host and never pushed to a registry.
