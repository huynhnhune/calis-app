---
type: "Decision"
title: "Photos are private files, resized on the phone"
description: "Two private Storage buckets, owner folders, 1600px JPEG, short-lived signed links."
status: "stable"
tags: [photos, storage, privacy]
---

# Photo storage

**Decision (2026-11-28):** Photos live in two private Supabase Storage buckets: `group-media` (album and session photos, readable by the group) and `challenge-photos` (commitment-challenge before/after photos, readable by the owner and the leader). Every file sits under `<group id>/<owner id>/`, and the database refuses a photo record whose path is outside the owner's folder.

The phone resizes each photo before uploading: longest side at most 1600px, JPEG quality 0.8, so a photo is usually 200–400 KB. This keeps the group well inside the 1 GB Free Storage quota for years (see [/decisions/infrastructure.md](/decisions/infrastructure.md)).

Images are shown through signed links that expire after one hour, never public URLs, so a forwarded link stops working. Challenge photos follow [/decisions/privacy.md](/decisions/privacy.md) and [/decisions/commit-challenge.md](/decisions/commit-challenge.md).
