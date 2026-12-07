# Drip Tavern

**A gamified daily faucet on Gno.land — claim 0.1 GNOT a day, grow your
streak, climb the leaderboard.**

Drip Tavern is an entry for the [Gnome Tavern Hackathon](https://dorahacks.io/hackathon/gnome-tavern/detail)
(Gno.land × DoraHacks). It is a single Gno realm plus a static frontend.
No backend, no accounts, no real value — Onyx testnet only.

- **Live realm:** https://gnoweb.onyx.testnets.gno.land/r/g1etkca9cx9dzzv2088e5r4auj3fw0pjlprl2lle/driptavern
- **Frontend:** `frontend/` (static, GitHub Pages-ready — live URL added once this repo is public)
- **Faucet (get testnet GNOT):** https://faucet.gno.land (pick Onyx)

## How it works

- Any address can **Claim 0.1 GNOT once per UTC day** from the pool.
- Claiming on consecutive days grows your **streak**; miss a day and the
  next claim resets it to 1.
- The **leaderboard** ranks the top 10 streaks (ties broken by total
  claims, then address).
- Anyone can **Fund** the pool at any time — every GNOT sent goes straight
  to future claims.

## Status: live on Onyx testnet

- Realm deployed: height **1690010**, tx
  `836ba7ca146b1c6b4b1c2e0667cfb6bcddf46baacd52e113f483ae1cd47af43d`
- Pool funded: **298.4297 GNOT** from the official Onyx faucet
  (300 GNOT claimed; the rest went to deploy + fund fees) — about 2,984 claims.
  Fund tx at height **1690136**.
- First live Claim (end-to-end test, deployer address): height **1690562**,
  tx `t3vdZh9LRj72Yib9+vx3mstmBfxwTgQtGwJKbLqr8HI=`, returned streak 1.
  Pool went 298.429700 → 298.329700 GNOT, total claims 0 → 1 — verified via
  `qrender`, `qeval_json`, and gnoweb.
- `gno fmt/lint/test` pass on the realm (5 filetests: happy path + streak
  reset, double-claim panic, empty-pool panic, Fund-via-code-realm bypass,
  leaderboard ordering).

## Use it

**With the frontend** (needs the Adena wallet extension):

1. Install Adena from https://adena.app/ and switch it to the Onyx testnet
   (the page offers to add/switch the network for you).
2. Get free testnet GNOT from https://faucet.gno.land (pick Onyx).
3. Open the frontend, connect Adena, click **Claim 0.1 GNOT**.
   Come back tomorrow to grow your streak.

**Without the frontend:** open the realm on gnoweb and use the **Actions**
tab (per-function forms + Adena connect) — `Claim`, `Fund`, and all the
read-only queries work there too.

**From the CLI:**

```sh
# Claim (needs a funded key on onyx-1; gas ~3.13M, fee 10000ugnot)
gnokey maketx call -pkgpath gno.land/r/g1etkca9cx9dzzv2088e5r4auj3fw0pjlprl2lle/driptavern \
  -func Claim -gas-fee 10000ugnot -gas-wanted 4000000 \
  -chainid onyx-1 -remote https://rpc.onyx.testnets.gno.land:443 <your-key>

# Fund the pool with 1 GNOT
gnokey maketx call -pkgpath gno.land/r/g1etkca9cx9dzzv2088e5r4auj3fw0pjlprl2lle/driptavern \
  -func Fund -send 1000000ugnot -gas-fee 10000ugnot -gas-wanted 4000000 \
  -chainid onyx-1 -remote https://rpc.onyx.testnets.gno.land:443 <your-key>
```

## Realm API

`gno.land/r/g1etkca9cx9dzzv2088e5r4auj3fw0pjlprl2lle/driptavern`

| Function | What it does |
|---|---|
| `Claim() int64` | Pays 0.1 GNOT to the caller, once per UTC day. Returns the new streak. Panics if already claimed today or the pool is empty. |
| `Fund() int64` | Accepts ugnot sent with the call and adds it to the pool. Returns the pool balance. Only directly callable by an EOA (`IsUserCall()` + `OriginSend()`). |
| `PoolBalance() int64` | Pool balance in ugnot, read from bank state (source of truth). |
| `PoolFunded() int64` | Total ugnot ever funded (informational). |
| `TotalClaims() int64` | Total successful claims. |
| `StreakOf(addr) int64` | Current streak of an address (0 if never claimed). |
| `TotalOf(addr) int64` | Total claims of an address. |
| `CanClaim(addr) bool` | Whether an address can claim right now. |
| `TopStreaks() []LeaderEntry` | Top 10 streaks, sorted by streak, then total, then address. |
| `Today() int64` | Current UTC day number (`unix / 86400`). |
| `Render(path) string` | Realm home page as Markdown: pool, totals, leaderboard. |

## Repo layout

```
gnome-tavern/
├── README.md              # this file
├── GROUNDWORK.md          # hackathon rules, prize verification, ideas, schedule
├── SPIKE.md               # Fase 1 spike report: coin flow, frontend↔realm, faucet
├── gno-v1.8.1.tar.gz      # Gno v1.8.1 source (for GNOROOT)
├── gnoroot/               # Gno v1.8.1 source tree (GNOROOT)
├── realm/
│   ├── counter/           # official example realm (toolchain check, not the entry)
│   ├── spike/             # coin-flow spike (Fund/PayOut + bypass filetest)
│   └── driptavern/        # Drip Tavern — the entry (realm + 5 filetests)
├── frontend/              # static single-page frontend (GitHub Pages-ready)
│   ├── index.html
│   ├── gno.js             # RPC client (qrender/qeval) + Adena MsgCall builders
│   ├── app.js             # UI + Adena wallet wiring
│   └── README.md          # frontend notes + verified protocol findings
└── tools/
    ├── qeval.py           # query the live realm (qeval_json / qrender)
    ├── gno-rpc-shim.py    # local plain-HTTP shim so gnokey can reach the HTTPS RPC
    └── test-gno.cjs       # live test for frontend/gno.js (node)
```

## Development

Toolchain: `gno`, `gnokey`, `gnodev` **v1.8.1** in `~/.gno/bin`,
`GNOROOT=~/workspace/gnome-tavern/gnoroot`.

```sh
export PATH="$HOME/.gno/bin:$PATH"
export GNOROOT="$HOME/workspace/gnome-tavern/gnoroot"

# realm tests
cd realm/driptavern
gno fmt ./... && gno lint ./... && gno test ./...

# local devnet + web UI
gnodev .

# frontend (no build step)
cd ../../frontend
python3 -m http.server 8000   # open http://localhost:8000

# live test of the frontend's RPC layer (reads the Onyx realm)
node ../tools/test-gno.cjs
```

Notes for maintainers:

- `gnokey` cannot speak TLS to the Onyx RPC directly in this environment —
  run `tools/gno-rpc-shim.py` (listens on `127.0.0.1:26657`) and point
  `gnokey` at `-remote 127.0.0.1:26657`.
- The deployer key `driptavern-dev` (address
  `g1etkca9cx9dzzv2088e5r4auj3fw0pjlprl2lle`) has **no passphrase**
  (stored unencrypted — testnet only). Its mnemonic is in `.dev/`
  (chmod 600). Use `-insecure-password-stdin` with an empty line for
  non-interactive `gnokey` calls.
- Gas (measured live): Fund ~2.95M, Claim ~3.13M — use
  `-gas-wanted 4000000` and `-gas-fee 10000ugnot` for realm calls.
  A first Claim costs ~115,700 ugnot total (10,000 gas fee + 105,700
  storage fee for the new user entry) against a 100,000 ugnot payout.
- Onyx deploys go through the "inert" policy: `addpkg` only parks the
  package until GPAS auto-reviews and enables it — no manual step needed.
- The frontend reads the chain with plain `fetch` (the Onyx RPC sends
  `access-control-allow-origin: *`); writes go through Adena `DoContract`
  with a lowercase-fields `MsgCall` (`caller, send, max_deposit, pkg_path,
  func, args`) — see `frontend/README.md` for the verified details.

## Submission checklist

- [x] Realm deployed live on Onyx testnet
- [x] Pool funded (298.4297 GNOT)
- [x] End-to-end Claim proven on-chain
- [x] Frontend (static, Pages-ready)
- [x] README
- [ ] Public repo (to be published by the author)
- [ ] Demo video
- [ ] DoraHacks submission (deadline: 18 Dec 2026, 01:00 UTC)

## Disclaimer

Testnet only. GNOT on Onyx has no real-world value, and nothing here is
financial advice. The pool is funded from the public faucet; claims are
limited to 0.1 GNOT per address per UTC day so the pool lasts.
