# Crooked Sink on TrailBase: plan

TrailBase v0.35.12 (Rust, SQLite, OSL-3.0, alpha). Image `docker.io/trailbase/trailbase`, 134 MB on disk.

## Band facts (content seed, all editable in the admin)
- Rock and metal covers. Four members: female lead vocals, guitar, bass, drums.
- Name: from the Ghent saying "ne scheve lavabo" (a crooked sink). Public wording is the band's call.

## Verified in a spike (not just docs)
- `trail run --public-dir /pub` serves plain static HTML/CSS/JS from the same binary. One container.
- SQL migrations in `traildepot/migrations/U<ts>__name.sql` create tables and seed data. Applied on restart.
- Record APIs are declared in `config.textproto`. `acl_world: [READ]` gives public reads; `acl_world: [CREATE]` gives create-only.
- Monthly poll in pure SQL, no code: `poll_votes` (unique `visitor, month`; trigger rejects any month except the current one) plus a trigger-maintained `poll_tally` table that the page reads with `?filter[month]=YYYY-MM`. Results: a repeat vote gives 400 (unique), a forged month gives 400 (trigger), anonymous read of votes gives 403. The poll resets itself each month.

## Gotchas found
- SQLite forbids `strftime('now')` in `CHECK`; use a `BEFORE INSERT` trigger.
- TrailBase cannot infer schema for aggregate views, so `poll_results` as a view fails to load; use the tally table.
- Admin password is random and printed in the first-start logs. Set it with `trail user change-password admin@localhost <pw>`.
- Image runs non-root; the bind-mounted `traildepot` needs matching ownership (Synology: set PUID/PGID via `user:` in compose).
- No user cron, no outgoing booking emails without WASM. Bookings are read in the admin.
- No general API rate limit: honeypot field, length `CHECK`s.
- Static serving is not conditional, so the Shows page cannot 404. `shows.html` reads `settings.shows_enabled`, hides the nav link and shows "coming soon" when off.

## Still to verify while building
- Admin UI: edit rows and upload a member photo or audio file via a `std.FileUpload` column, as a non-coder would.
- arm64 image on the Synology.

## Pages (same as before)
Home, About, Music, Shows (off by default), Contact. Palette:`#4A5D42` / `#F5F2EB` / `#1A1A1A` / `#B89B5E`.

## Front end (plain, fast, modern)
- No framework, no build step. Port the 20 KB `pocketbase/pb_public` frontend and adapt to the TrailBase APIs.
- Effects in CSS only: scroll-driven reveals, `view-transition` page changes, a CSS-only slider with `scroll-snap`, an animated gradient hero.
- Accessibility: `prefers-reduced-motion` disables all motion, text sits on solid or high-contrast overlays (checked against WCAG AA), real HTML for everything, visible focus, mobile-first.
- Budget: under 100 KB per page excluding photos and audio.

## Build steps
1. `traildepot/migrations` (schema + seed), `config.textproto`, `docker-compose.yml` with `PUBLIC_DIR`, README with the Synology steps.
2. Port the front end, add the effects.
3. Verify headless at 390 px and 1280 px, with and without reduced motion, and the non-coder admin walkthrough.
4. Initial commit in `crooked-sink/trailbase`.
