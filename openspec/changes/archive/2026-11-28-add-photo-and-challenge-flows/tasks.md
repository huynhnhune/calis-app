## 1. Database

- [x] 1.1 Failing tests for `community` / Path outside the owner's folder and `challenges` / After photo in the last three days, then a migration redefining `add_photo` with the folder check; existing tests use owner paths; `npm test -w @calis/db` passes

## 2. Domain

- [x] 2.1 Failing test for `community` / Large photo is resized, then `fitWithin(w, h, max)`

## 3. API

- [x] 3.1 `shared/photos.ts` (resize to JPEG) and API methods `uploadPhoto`, `photoUrl`, `album`, `joinChallenge`, `logChallenge`, `setAfterPhoto`, `createChallenge`; `Challenge` carries `checkedToday`, `myBeforePhoto`, `myAfterPhoto`; fake API entries; type check passes

## 4. Screens

- [x] 4.1 Failing component tests, then the Album sub-tab (Post to the album)
- [x] 4.2 Failing component test, then the session photo button (Photo after check-in)
- [x] 4.3 Failing component tests, then challenge join with a before photo, check-in, after photo
- [x] 4.4 Failing component test, then challenge creation for the leader (Create Core 30 ngày)

## 5. Integration

- [x] 5.1 `npm run check` is green
