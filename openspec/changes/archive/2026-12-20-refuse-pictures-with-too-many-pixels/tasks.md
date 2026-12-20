# Tasks

## 1. Browser

- [x] 1.1 Refuse in `pictureFrom` a picture that declares more than 16,000,000 pixels; checked by `web/tests/picture.test.ts` with crafted PNG and JPEG headers
- [x] 1.2 Refuse in `encodePicture`, before decoding, a PNG or JPEG that declares more than 100,000,000 pixels, and have the engine say so; checked by `web/tests/picture.test.ts` and the browser test in `web/e2e/images.spec.ts`
- [x] 1.3 Browser test that a `.malzeit` file with a picture of 30,000 by 30,000 pixels is refused and one of 4000 by 4000 opens (`web/e2e/files.spec.ts`)

## 2. Server

- [x] 2.1 Read the declared size of a PNG or JPEG in `rooms.py` and refuse a room picture with no size or more than 16,000,000 pixels; checked by `server/tests/test_rooms.py` with crafted headers

## 3. Verify

- [x] 3.1 `python3 dev/verify.py` passes

## Workflow follow-up

- Archive the change in the same pull request.
