# Tasks

## 1. The policy

- [x] 1.1 Run the browser suite under `default-src 'self'; img-src 'self' data:` with a listener for `securitypolicyviolation`, and list what breaks (design, "Find the policy by running under the strictest one")
- [x] 1.2 Send the policy from `AppHandler.end_headers`; verify with a `unittest` test that the page, a room link, an asset, a 404 and `/api/addresses` carry it

## 2. The tests under the policy

- [x] 2.1 Make the fixtures of `e2e/fixtures.ts` and `e2e/room.ts` log every breach as an error and keep it in `window.malzeitViolations`
- [x] 2.2 Define the picture and IndexedDB helpers of the image tests through `page.evaluate` with a string instead of `eval` in the page, and measure exported SVGs in an empty page
- [x] 2.3 Add `e2e/policy.spec.ts`: the header on the page, a room link and an error; a foreign fetch and picture, an inline script and `eval` blocked; "Work in a room" without a breach
- [x] 2.4 Run the whole browser suite with the policy on

## 3. Records and documents

- [x] 3.1 Record the policy and what it asks of new code and libraries (ADR-6HR8ZMTT), and add a rule to `openspec/config.yaml`
- [x] 3.2 Bring `web/CLAUDE.md` in step: the fixture checks the policy, and `npm run dev` runs without it
