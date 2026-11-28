## Context

Buckets and path policies exist in `20261128000900_supabase_only_storage_cron.sql` (not run in PGlite). `add_photo(kind, path, caption, session)` records a photo; `join_challenge` and `set_after_photo` take a photo id.

## Decisions

- **Upload then record.** The client uploads to `<bucket>/<group>/<user>/<uuid>.jpg`, then calls `add_photo` with the path. If recording fails the orphan file is removed. Bucket by kind: `challenge_before`/`challenge_after` → `challenge-photos`, others → `group-media`.
- **Path check in the database.** `add_photo` requires `path like '<group>/<uid>/%'`, so a record can never point into another member's folder even though Storage policies already guard reads.
- **Resize on the device.** `fitWithin(w, h, 1600)` (pure, in `@calis/domain`) gives the target size; `shared/photos.ts` draws to a canvas and exports JPEG 0.8. Canvas code is browser-only and covered by the end-to-end tests later, not by jsdom.
- **Signed links.** `photoUrl(kind, path)` asks Storage for a one-hour signed URL; TanStack Query caches it for 50 minutes.
- **API surface.** `uploadPhoto(kind, file, caption, sessionId)` returns the photo id and hides bucket and path from screens.

## Risks / Trade-offs

- HEIC photos from iPhone: Safari decodes them into the canvas, so the output is JPEG; other browsers may fail to decode HEIC and show an error.
