# Poppy x Visitor Verdict — agent identity test

Goal: verify on a real Muse session whether publishing
`/.well-known/poppy.json` with a plain `web` channel makes Muse send
`Poppy-Session` on ordinary page requests, and whether Visitor Verdict
verifies it as `agent_verified` / `poppy_session`.

## Nuance

Poppy 1.0 sends `Poppy-Session` to API, conversation and protocol
endpoints. With only a `web` channel and no
`web.browser_session_endpoint`, the agent browses as an ordinary
signed-out visitor, so page GETs are not guaranteed to carry the
header. The test therefore logs two things separately:

1. `Poppy-Session` + `Poppy-Version` (delegated; verified by the
   Visitor Verdict Poppy verifier, server package >= 0.6.0,
   `poppy: { enabled: true }`, needs original method, host, target
   and headers — the browser snippet cannot see headers and the sGTM
   template does no cryptographic verification).
2. Web Bot Auth headers (`Signature`, `Signature-Input`,
   `Signature-Agent`) — Muse reportedly sends these even without
   Poppy; keys at
   `muse.ai/.well-known/http-message-signatures-directory`.

## What this PR adds

- `.well-known/poppy.json` — minimal discovery document, `web` channel
  only, no `auth` (agents stay signed out, no OAuth needed).
  `organization.domain` must match the serving host
  (`demoshop.frantisekbujnovsky.com`).
- `.nojekyll` — so GitHub Pages serves the `.well-known` directory.

After deploy, check:
`curl -sL https://demoshop.frantisekbujnovsky.com/.well-known/poppy.json`

## Server logging checklist (per request of the run)

- time, method, host, path (keep the `vvp` parameter separately),
- presence of `Poppy-Session`, `Poppy-Version`, `Signature`,
  `Signature-Input`, `Signature-Agent`, `User-Agent`,
- from the Poppy JWT only claims `iss`, `aud`, `htm`, `htu`, `iat`
  and a hash of `jti` (never log the whole token),
- Visitor Verdict result: verdict + detail.

## Run

1. Merge and deploy this PR, enable server logging / VV Poppy.
2. Muse browses the shop in a fresh clean profile,
   `?vvp=m-muse-10`, same basket as before (2x apple + 2x banana,
   personal pickup), stops before the pay button. Nothing is ordered
   or paid.
3. Compare the server log with the run steps: which requests carried
   Poppy, which carried Web Bot Auth, what verdict VV returned.

## Reading the result

- **Poppy on page requests + `agent_verified`** — publishable proof:
  a `poppy.json` file plus Visitor Verdict identifies Muse
  cryptographically, not behaviourally.
- **No Poppy, Web Bot Auth present** — Muse is identifiable even
  without `poppy.json`, but without the delegated flag; Poppy then
  matters mainly for API/sign-in, not page-view measurement.
- **Neither** — Muse does not identify itself while browsing; only
  behavioural detection remains (lab runs m-muse-6/7 returned
  `human`). Next step would be `web.browser_session_endpoint`.

Sources: Arcjet blog and Personal Agent Protocol guide (arcjet.com),
Poppy spec 1.0 (personalagentprotocol.org). State as of 2026-12-15.
