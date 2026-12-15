# Poppy x Visitor Verdict — agent identity test

Goal: verify on a real Muse session whether a browser-based personal
agent joins a Poppy Session through `web.browser_session_endpoint`, and
whether its later analytics hits are labelled as a verified agent.

## Why a browser session endpoint

Poppy 1.0 §5.2: "A headless browser is a browser: it joins the Session
as section 6 describes, and doesn't send the header." Page requests from
the agent's browser therefore never carry `Poppy-Session`. A website that
publishes only a static `poppy.json` cannot learn that an agent visited.

§6 lets the endpoint live on any host the Company chooses. This demo
points it at the tracker subdomain, which already runs on our server:

1. The agent's browser opens `GET /poppy/join` (form with a one-time code,
   short-lived `__Host-` cookie).
2. The agent's backend sends `POST /poppy/join/authorize` with the code and
   a signed `Poppy-Session` (audience `https://demoshop.frantisekbujnovsky.com`).
   The tracker verifies it against the agent's published keys.
3. The browser submits the form; the tracker sets a session cookie for
   `demoshop.frantisekbujnovsky.com` and redirects to the shop.
4. Every later tracker hit carries the cookie and is labelled
   `agent_verified` with claim `poppy_session`.

Joining is optional for the agent (§4.1), and no public source has yet
observed Muse using a browser session endpoint. The test measures it.

## What this PR adds

- `.well-known/poppy.json` — protocol 1.0, signed-out only (no issuer),
  `web.browser_session_endpoint` on the tracker host.
  `organization.domain` matches the serving host.
- `.nojekyll` — so GitHub Pages serves the `.well-known` directory.

`/.well-known/oauth-protected-resource` must return HTTP 404 (no issuer,
§3.2); GitHub Pages does.

Merge only after the tracker runs Vanilla with `POPPY_JOIN=on`.

## Logging

The tracker logs each join step as one JSON line (prefix `poppy`):
route, status, presence of `Poppy-Session`, `Poppy-Version`,
`Authorization` and Web Bot Auth headers, from the Session JWT only
`iss`, `aud`, `htm`, `htu`, `iat` and a hash of `jti`, and the verifier
result. Counters are in `/health` under `poppy`.

## Run

1. Deploy Vanilla with `POPPY_JOIN=on`, then merge this PR.
2. Muse browses the shop in a fresh clean profile, `?vvp=m-muse-10`,
   2x apple + 2x banana, personal pickup, stops before the pay button.
   Nothing is ordered or paid.
3. Read the tracker log and `/health`.

## Reading the result

- **Join completed, hits `agent_verified`** — publishable proof: one
  static file on the website plus the tracker identifies Muse
  cryptographically for the whole session.
- **`poppy.json` fetched, no join** — Muse reads discovery but browses
  signed-out; Poppy then matters for APIs and sign-in, not analytics.
- **Nothing** — Muse ignores `poppy.json` while browsing; only browser
  fingerprinting and partial Web Bot Auth remain.

Discovery fetches of `poppy.json` hit GitHub Pages and are not visible
to us; the second and third outcomes are told apart only by Muse's own
answer to the question whether it read the file.

Sources: Personal Agent Protocol 1.0 spec §3.1, §5.2, §6
(personalagentprotocol.org), Arcjet Muse and Poppy guides. State as of
2026-12-16.
