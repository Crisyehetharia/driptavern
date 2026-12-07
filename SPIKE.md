# Drip Tavern — Spike Report (Fase 1)

Disusun: Senin 7 Des 2026 ~20:00 WIB. Semua spike dibuktikan dengan tes/chain live, bukan cuma baca docs.

## (a) Aliran koin masuk/keluar realm — TERBUKTI

**Pola yang dipakai** (dari `wugnot` + `disperse` + `docs/resources/effective-gno.md`):

- **Masuk (Fund):** user memanggil dengan `-send` (`gnokey maketx call -send 1000ugnot`).
  Realm membaca envelope dengan `unsafe.OriginSend().AmountOf("ugnot")`, dipasangkan
  dengan guard `cur.Previous().IsUserCall()` — keduanya wajib bersama (salah satu
  saja = bypass: intermediate code realm atau `maketx run` ephemeral realm bisa
  menghabiskan envelope sebelum koin sampai).
- **Keluar (Claim/PayOut):** `banker.NewBanker(banker.BankerTypeRealmSend, cur)` lalu
  `SendCoins(realmAddr, to, chain.Coins{...})`. Banker dibuat segar tiap panggilan
  dan TIDAK PERNAH disimpan (banker RealmSend = capability belanja yang tidak bisa
  dicabut — lihat `chain/banker` docs).
- **Saldo pool:** `banker.NewReadonlyBanker().GetCoin(realmAddr, "ugnot")` — bank state
  adalah sumber kebenaran, bukan counter di realm.
- **Perangkap yang dihindari (dari `gnoroot/AGENTS.md`):** `GetCoins().AmountOf()`
  dilarang untuk satu denom (pakai `GetCoin`); `IsUser()` dilarang untuk payment
  (pakai `IsUserCall()`); jangan interpolasi input path ke Markdown di `Render()`.

**Bukti 1 — filetest (`realm/spike/`, `gno test ./...` → `ok`, exit 0):**
- `z_0`: EOA fund 1000ugnot → pool 1000 → PayOut 400 → pool 600, beneficiary 400.
- `z_1`: intermediate code realm (`NewCodeRealm`) memanggil Fund dengan OriginSend
  1000ugnot → panic `Fund must be called directly by an EOA (maketx call)` (bypass tertutup).
- Catatan tooling: `gnowork.toml` kosong di root workspace WAJIB ada — tanpa itu
  `gno test` mencoba download `gno.land/r/spike` dari chain (gagal TLS via proxy egress).

**Bukti 2 — chain live (devnet lokal via `gnodev`, chain `dev`):**
- `Fund -send 1000ugnot` → OK, height 3, gas 1.873.576, event transfer 1000ugnot ke realm.
- `PayOut 400ugnot` → OK, height 5, gas 2.118.315 (gas-wanted 2.000.000 TIDAK CUKUP —
  pakai 3.000.000 untuk call realm koin).
- `qrender` setelahnya: `Pool balance: 600 ugnot`; saldo beneficiary 400ugnot (auth query).
- Key dev yang dipakai: `devtest1` (mnemonic dev publik dari docs Gno — testnet lokal saja).

**Catatan gas untuk realm ASLI (driptavern, bukan spike):** realm yang lebih besar
memakan gas lebih banyak — di devnet lokal `Fund` (1 GNOT) memakai **2.916.827**
gas dan `Claim` memakai **3.102.263** gas. Untuk semua call Drip Tavern pakai
`-gas-wanted 4000000` (3.000.000 TIDAK CUKUP untuk Claim).

## (b) Frontend ↔ realm — TERBUKTI (baca) / TERVERIFIKASI (tulis)

**Baca — dibuktikan live via curl ke devnet lokal (endpoint sama dengan Onyx RPC):**
- `abci_query?path="vm/qrender"&data=<base64("gno.land/r/spike:")>` → Markdown `Render()`
  (`# Spike\n\nPool balance: 1000 ugnot`). Perhatikan sintaks data: `<pkgpath>:<path>`.
- `abci_query?path="vm/qeval_json"&data=<base64("gno.land/r/spike.PoolBalance()")>` →
  Amino JSON `{"results":[{"T":{"@type":"/gno.PrimitiveType","value":"1024"}}]}` (int64).
  Nilai ada di field `N` (base64 int64 little-endian) saat non-zero.
- Transport: `GET https://rpc.onyx.testnets.gno.land:443/abci_query?...` — sama persis dari
  JavaScript statis (fetch). Perhatian: query yang gagal tetap HTTP 200 — cek
  `response.ResponseBase.Error`, bukan status HTTP.
- RPC Onyx live terverifikasi: `abci_info` → `LastBlockHeight 1689244`, app `gnoland`.

**Tulis — terverifikasi dari definisi tipe SDK Adena (`@adena-wallet/sdk`):**
- `AdenaWallet.DoContract` dengan pesan `/vm.m_call` (`MsgCall`, dari `@gnolang/gno-js-client`)
  — pola yang sama dengan `gnokey maketx call` (termasuk `-send` untuk Fund).
- Alur: `AddEstablish` → `GetAccount` → `DoContract(MsgCall)` → `broadcastTransaction`.
- Caveat: Adena MENOLAK bank `MsgSend` dari dapp — selalu pakai `MsgCall`.
- Fallback tanpa frontend sama sekali: tab **Actions** gnoweb (form per fungsi + connect Adena)
  sudah cukup untuk demo; plus **GnoConnect** (tx link `$help&func=Claim` + meta tag).

## (c) Faucet Onyx — TERJAWAB

- Faucet hub live: https://faucet.gno.land — Onyx tercantum Available.
- Jumlah per klaim (dari JS bundle live faucet hub): **pilihan 100 / 200 / 300 GNOT**
  (`amounts:[100,200,300]`, API `https://faucet.onyx.testnets.gno.land`).
  Dengan klaim 0,1 GNOT/hari, 300 GNOT = **3.000 klaim** — pool sangat cukup.
  (Default gnofaucet di repo adalah 10 GNOT/request — angka live 100–300 yang berlaku.)
- **Klaim butuh hCaptcha di browser** — tidak bisa dilakukan subagent tanpa browser.
  Langkah: parent/Crisye buka faucet.gno.land → pilih Onyx → masukkan alamat
  `g1etkca9cx9dzzv2088e5r4auj3fw0pjlprl2lle` (key `driptavern-dev`, mnemonic testnet
  tersimpan chmod 600 di `~/workspace/gnome-tavern/.dev/key-add-output.txt`) →
  selesaikan captcha → pilih 300 GNOT. Cooldown antar klaim belum diketahui (cek saat klaim).
- Keypair testnet `driptavern-dev` sudah dibuat (alamat di atas). **Testnet saja.**

## Keputusan desain untuk realm (Fase 2)

- Klaim 0,1 GNOT (= 100.000 ugnot) sekali per **hari UTC** (day = unix/86400) — lebih adil
  dari rolling 24 jam dan mencegah drift.
- Streak: klaim di hari berurutan → +1; bolong → reset ke 1 pada klaim berikutnya.
- Leaderboard: top 10 by streak (tie-break: total klaim, lalu alamat).
- `Fund()` pola spike; `Claim()` tanpa pembayaran masuk (pool yang membayar).
- Gas: pakai `-gas-wanted 4000000` untuk semua call (Fund ~2,9M; Claim ~3,1M —
  diukur live di devnet lokal, 7 Des).
- Deploy: `gno.land/r/<g1-addr>/driptavern`, chain `onyx-1`, RPC
  `https://rpc.onyx.testnets.gno.land:443`. Storage deposit 100 ugnot/byte.
