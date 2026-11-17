# Crooked Sink website (TrailBase)

Plain HTML/CSS/JS served by [TrailBase](https://trailbase.io) (Rust + SQLite, one container). The band edits everything in the TrailBase admin; no code needed.
TrailBase is pre-1.0 ("alpha"): pin the image tag in `Dockerfile` once you are happy, and keep backups.

## Run (Synology / any Docker)
```bash
cp .env.example .env     # set ADMIN_PASSWORD (first start only); PUID/PGID = owner of ./data (`id <user>` over SSH)
docker compose up -d --build
```
- Site: http://localhost:14000 (`PORT`)
- Admin: http://localhost:14000/_/admin/ , log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`
- First start creates the schema, sample content (4 members, 5 tracks, poll, shows) and the admin. Data lives in `./data` (database, uploads, config): back that folder up.
- Change the admin password later: `docker exec crookedsink /app/trail user change-password <email> <new>`.

## What the band edits (admin -> Tables)
| Table | What |
|---|---|
| `settings` (1 row) | tagline, intro, story, genres and "what we need" lists (comma separated), phone, email, social links, Calendly link, map position, **`shows_enabled` (0/1) switches the Shows page and its menu link** |
| `members` | name, role, bio, **photo** (upload), `video_url` (YouTube or .mp4 link) |
| `tracks` | title, artist, our version, note, **audio** (upload) |
| `slides` | home slider **image** (upload) and alt text |
| `shows` | `date` as `2026-12-31T20:00`, venue, city, tickets link, photo for past shows |
| `poll_options` | choices for the monthly poll (`active` 0/1). Votes and counts reset themselves each month |
| `bookings` | requests from the contact form (read-only inbox) |

Missing photos and images fall back to placeholders.

## How it works
- `site/` is the static front end (no build step; the self-hosted Bebas Neue font lives in `site/assets/fonts/`; the only third-party embeds are the Spotify playlist on the Music page, the OpenStreetMap map and the optional Calendly widget on the Contact page, all in iframes). `seed/` holds the SQL migrations (schema + sample data) and `config.textproto` (public may read content and create bookings/votes; nothing else).
- Monthly poll: one vote per visitor per month (`unique(visitor, month)`), only for the current month and active options (trigger), counted by a trigger into `poll_tally`.
- Shows: when `shows_enabled` is 0 the page shows "coming soon" and hides itself from the menu and search engines (TrailBase cannot 404 a static file conditionally).
- Contact form: honeypot field and length limits; TrailBase has no outgoing mail here, so check `bookings` in the admin.

## Reverse proxy on DSM
Control Panel -> Login Portal -> Advanced -> Reverse Proxy: `crookedsink.be` HTTPS -> `localhost:4000`, with a Let's Encrypt certificate. Consider limiting `/_/admin` to your LAN or VPN.

## Update the NAS
`./scripts/deploy.sh` uploads `site/`, `seed/` and the Docker files over `ssh nas` and rebuilds the container (about 20 s downtime). `./data` and `.env` on the NAS (database, uploads, config, admin) are never touched. New migrations in `seed/migrations/` are applied on restart; `config.textproto` is only installed on first start, so edit it in `/volume1/docker/crookedsink/data/` directly.

## Pull the NAS data into the local site
`./scripts/pull-from-nas.sh` copies the live database (a consistent snapshot, taken while the NAS keeps running), `uploads/` and `config.textproto` from the NAS over `./data` and restarts the local container. The NAS is only read. The previous local data stays in `./data.before-pull` (one generation). The NAS admin account comes along, so locally you log in with the NAS admin password.

## Develop
Edit `site/` and `docker cp` it into the container, or rebuild. Schema changes are new files in `seed/migrations/` (`U<timestamp>__name.sql`, append-only).
