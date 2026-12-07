# Drip Tavern — Frontend

Static single-page frontend for the Drip Tavern realm (Gnome Tavern Hackathon).
No build step, no npm dependencies, no backend. Host it anywhere static —
GitHub Pages included.

## Files

- `index.html` — the page (inline CSS, loads `gno.js` + `app.js`).
- `gno.js` — Gno RPC client: reads the live realm via `vm/qrender` and
  `vm/qeval_json` on the Onyx RPC, plus Adena `MsgCall` message builders.
  Works in the browser **and** in Node (used by the live test).
- `app.js` — UI + Adena wallet wiring (connect, network switch, Claim, Fund).

## Run locally

```sh
cd frontend
python3 -m http.server 8000
# open http://localhost:8000
```

## How it talks to the chain

- **Reads** — `GET https://rpc.onyx.testnets.gno.land:443/abci_query` with
  `path="vm/qrender"` (realm `Render()` markdown: pool, totals, leaderboard
  table) and `path="vm/qeval_json"` (`PoolBalance()`, `PoolFunded()`,
  `TotalClaims()`, `Today()`, `StreakOf("…")`, `TotalOf("…")`,
  `CanClaim("…")`). The Onyx RPC sends `access-control-allow-origin: *`,
  so browser `fetch` works from any origin. A failed query still returns
  HTTP 200 — the code checks `ResponseBase.Error`, never the HTTP status.
- **Writes** — Adena extension (`window.adena.DoContract`) with a single
  `/vm.m_call` message per action. Claim: `gasFee 10000`, `gasWanted
  4000000` (Claim uses ~3.13M gas, measured live). Fund: same gas, plus
  `send: "<n>ugnot"`. Adena rejects bank `MsgSend` from dapps, so Fund
  also goes through `MsgCall` with `send` attached.
- **Network** — on connect the page checks Adena's network; if it is not
  `onyx-1` it tries `SwitchNetwork`, then `AddNetwork` (Onyx testnet,
  `https://rpc.onyx.testnets.gno.land:443`) and switches again.

## Verified findings baked into `gno.js`

- **qeval int64** (`T.value "1024"`): value is field `N`, base64 of an
  8-byte little-endian int64; `N` absent means 0. (`T.value` itself is a
  constant artifact, not the result.)
- **qeval bool** (`T.value "4"`): value is the **low byte** of field `N`
  (1 = true, 0 = false); `N` absent means false. Upper bytes of `N` are
  stale VM data. Verified with `Today() > 0` / `Today() < 0` and with
  `CanClaim` flipping true → false across the first real Claim.
- **qeval address args** must be string literals: `CanClaim("g1...")`.
  Bare `g1...` literals fail with `name ... not declared`.
- **MsgCall shape** (`@gnolang/gno-js-client` 4.0.0): lowercase fields
  `{caller, send, max_deposit, pkg_path, func, args}`. An empty
  `max_deposit` falls back to the chain default deposit
  (`processStorageDeposit` in `keeper.go`) — the same default `gnokey`
  uses, which is how the live Fund/Claim txs ran.
- **Claim cost** (live, height 1690562): gas used 3,134,917; total tx cost
  115,700 ugnot (10,000 gas fee + 105,700 storage fee for the first claim
  of a new address) against a 100,000 ugnot payout — net ~15,700 ugnot.
  The caller needs at least the gas fee up front; the storage fee settles
  after the payout lands.

## Live test

```sh
node ../tools/test-gno.cjs
```

Runs every read the page uses against the live realm and asserts the
accounting identity `poolBalance == poolFunded - totalClaims * 100000`,
the deployer's post-claim state, the bool parser (both polarities), the
Render leaderboard parse, and the Adena message shapes.
