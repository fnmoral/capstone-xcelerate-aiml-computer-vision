# Backup and restore

Move FallGuard's data (organizations, accounts, fall events, reports, logs, videos) to another
machine: a laptop for a quick demo, or a new server.

| Script | What it does |
|---|---|
| `backup.sh <folder> [compose files]` | Saves the database (`fallguard-db.dump`) and the videos (`recordings.tar.gz`) from a running stack |
| `restore.sh <folder> [compose files]` | Replaces a stack's database with the backup and adds the videos |

Run both from the repo root (WSL, Linux or the server). They hold people's emails and videos: keep
backups out of git (`backups/` is ignored).

## On a laptop (quick demo)

1. Docker running (on Windows: WSL), the repo checked out, and the root `.env` (see `.env.example`) with:
   ```
   PROD_MODE=true
   REQUIRE_EMAIL_VERIFICATION=false
   STREAM_HUB_RETENTION_DAYS=0   # required: videos keep their old dates and would be deleted at once
   APP_SECRET=...                # the old server's value, or the saved email password must be entered again
   ```
2. `bash deploy/backup/restore.sh backups/<folder>`
3. `docker compose up -d --build` (no GPU: add `-f docker-compose.yml -f docker-compose.cpu.yml`).
4. Open http://localhost:3000 and sign in with an old account (same passwords).

## On a new server

Same steps with the server's compose files, before the first start of the web app:

```bash
bash deploy/backup/restore.sh <folder> -f docker-compose.yml -f docker-compose.azure.yml
bash deploy/azure/deploy.sh
```

## Notes

- The restore stops if the database already has fall events; `FORCE=1` replaces them.
- The SMS provider (Twilio) is cleared on restore, so SMS messages go to the log; `KEEP_SMS=1` keeps it.
  Email settings are kept.
- Cameras keep their old gateway. On the new machine, add the cameras again through its gateway.
- Analytics counts the last 7, 14 and 30 days only. Older falls appear in Fall Events and Reports.
