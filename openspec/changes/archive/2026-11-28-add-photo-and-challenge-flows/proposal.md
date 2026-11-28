## Why

The database already accepts photos and challenge joins, but the app cannot upload a file, so members cannot post to the album, add session photos, join "Core 30 ngày" with a before photo, check in to a challenge or submit the after photo, and the leader cannot create a challenge.

## What Changes

- Upload photos to private Storage after resizing them on the phone (longest side 1600px, JPEG); show them through one-hour signed links.
- `add_photo` rejects a path outside `<group>/<owner>/`.
- Album sub-tab in the Group screen; "Thêm ảnh buổi tập" on a session after check-in.
- Challenge flows: join (commit challenges ask for a before photo), daily challenge check-in, log a value for total/progress challenges, after photo in the last three days.
- Leader: create a challenge (name, type, dates, minimum rate, penalty, target).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `community`: album posting and a new photo storage requirement.
- `park-sessions`: session photo button after check-in.
- `challenges`: joining with a before photo, after-photo window, check-in, creation by the leader.

## Impact

- Migration redefining `add_photo`; `packages/domain` gains `fitWithin`; web gains `shared/photos.ts` and new API methods (`uploadPhoto`, `photoUrl`, `album`, `addPhoto`, `joinChallenge`, `logChallenge`, `setAfterPhoto`, `createChallenge`).
- Knowledge: [/decisions/photo-storage.md](../../../knowledge/decisions/photo-storage.md).
