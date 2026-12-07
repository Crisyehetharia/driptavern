# Gnome Tavern Hackathon — Groundwork

Disusun: Senin 7 Des 2026 ~19:10 WIB. Crisye: **GAS (18:54 WIB)**.
Deadline submit: **18 Des 2026, 08:00 WIB** (18 Des 01:00 UTC) — tersisa ~11 hari.
Target: **Builder Award $500** (14 tersedia). JANGAN daftar/submit dulu — groundwork saja.

---

## 1. Verifikasi aturan & hadiah

### 1.1 Halaman resmi DoraHacks — TIDAK bisa diverifikasi langsung

- URL: https://dorahacks.io/hackathon/gnome-tavern/detail
- Percobaan 1 (sweep sore): HTTP 405. Percobaan 2 (groundwork, `browser.open`): `upstream_fetch_failed`, tanpa status HTTP.
- **JANGAN di-retry** (instruksi runtime). Semua angka di bawah ini dari sumber sekunder + materi resmi organizer yang bisa diakses — dicatat jujur per sumber.

### 1.2 Hadiah — TERSELESAIKAN: $40.000 (bukan $20.000)

Selisih antar sumber ternyata soal **retention prize**, bukan upfront:

| Sumber | Total | Upfront | Retention | Keterangan |
|---|---|---|---|---|
| Listing lama (Hack123, AlphaGrowth, CoinFomania, devconnect) | $20.000 | $10.000 | s.d. $10.000 | snapshot sebelum 27 Nov |
| DevGrants Daily, CompeteHub, MoonHub, HackOdds | $40.000 | $10.000 | s.d. $30.000 | snapshot sesudah 27 Nov |
| Postingan Facebook resmi DoraHacks, 4 Des | $40.000 | — | — | banner: "PRIZE POOL $40,000, SUBMISSIONS Nov 23 – Dec 18, WINNERS 16 Projects" |
| Akun X resmi @_gnoland (dikutip TopKOLs + SeedOps) | $40.000 | — | — | "We've added $20,000 to the Gnome Tavern Hackathon prize pool, bringing the total to $40,000" (27 Nov) |

**Kesimpulan:** pool awal $20.000, **ditambah $20.000 pada 27 Nov 2026** → total resmi sekarang **$40.000 dalam GNOT**. Upfront TIDAK berubah: **$10.000 untuk 16 proyek — 1st $2.000, 2nd $1.000, 14 Builder Award @ $500**. Retention: pemenang bisa dapat lagi s.d. 1× hadiah upfront di bulan ke-3 dan s.d. 2× di bulan ke-6 (contoh: Builder Award $500 → total maks $2.000). **Retention TIDAK dijamin** dan sisa yang tidak diberikan kembali ke organizer. Hadiah dibayar dalam GNOT pada harga pasar di hari pembayaran (atau USDC bila hukum/komplain mengharuskan).

### 1.3 Timeline resmi (dari MoonHub — ringkasan aturan DoraHacks)

| Tanggal | Kejadian |
|---|---|
| 23 Nov 2026, 01:00 UTC | Submissions dibuka |
| **18 Des 2026, 01:00 UTC = 18 Des 08:00 WIB** | **Submissions ditutup** |
| 18–21 Des | Penjurian |
| 21 Des | Pemenang diumumkan + dihubungi untuk KYC |
| 22 Des | Batas akhir KYC pemenang (terlambat = payout tertunda) |
| 23–24 Des | Hadiah dibayar (GNOT / USDC bila diharuskan) |

### 1.4 Aturan lengkap (dari DevGrants Daily + MoonHub)

- **Tema bebas.** dApp, realm, developer tool, atau demo kecil — semua lolos.
- **Syarat submit:** (a) deployment yang berfungsi di **testnet Gno.land** + tautan; (b) **repo publik** dengan realm/package Gno asli; (c) **README + video demo** proyek yang berfungsi; (d) nama proyek **TANPA prefix "Gno"** dan tanpa branding yang mirip produk resmi.
- **Bobot penjurian:** kualitas teknis 40%; daya tarik pengguna 20%; kreativitas 20%; dokumentasi & demo 20%.
- **Satu hadiah upfront per proyek.** Proyek yang sudah dimulai sebelum hackathon BOLEH ikut bila memenuhi syarat.
- **Pseudonim boleh** — cek identitas hanya untuk pemenang, sebelum payout. Pemenang **wajib KYC**.
- **Kepemilikan:** tanpa ekuitas, tanpa pengalihan IP, tanpa eksklusivitas.
- **Eligibilitas:** individu/tim di seluruh dunia, usia ≥18 tahun; screening sanksi/yurisdiksi terbatas berlaku.
- **Retention checks (bila mengejar retention):** live di mainnet; rilis bulanan; pengguna unik; transaksi; ukuran komunitas.
- **Cara daftar:** via DoraHacks (halaman event) — **BELUM dilakukan; jangan daftar sebelum proyek siap.**
- **Kompetisi sudah ramai:** per Weekly Update Gno.land 4 Des, sudah **125+ builds** masuk; HackOdds mencatat ~552 rival ($40K / 552 ≈ $72 per rival). Target realistis = salah satu dari 14 Builder Award $500, bukan juara 1.

### 1.5 Yang BELUM terverifikasi — cek ulang dari browser sebelum submit

- Isi persis halaman listing DoraHacks (aturan final, formulir submit, kolom yang wajib diisi).
- Apakah ada klausul tambahan (mis. lisensi, larangan AI, batas tim) yang tidak tercantum di agregator.

---

## 2. Gno.land — yang dipelajari dari docs resmi

Sumber utama: https://docs.gno.land/builders/getting-started/ dan /builders/quickstart/ (diambil 7 Des 2026).

### 2.1 Bahasa Gno

- **Gno = varian deterministik Go.** Kalau bisa Go, bisa Gno — minus yang tidak cocok on-chain: **tanpa goroutine, tanpa `os`, tanpa networking**, hanya import stdlib atau `gno.land/...`.
- **Realm** (`gno.land/r/...`) = stateful (smart contract). **Package** (`gno.land/p/...`) = stateless (library). Package murni tidak boleh import realm.
- Variabel top-level realm **otomatis persist** ke chain state setiap transaksi.
- Fungsi crossing: parameter pertama `realm`, mis. `func Increment(_ realm) int`. Di test dipanggil sebagai `Increment(cross(cur))`; dari `gnokey` otomatis crossing.
- `Render(path string) string` — mengembalikan Markdown yang ditampilkan gnoweb di browser. Ini UI bawaan realm (gratis, tanpa frontend).
- Toolchain mirip Go: `gno fmt`, `gno lint`, `gno test` (file `_test.gno`).

### 2.2 Tooling

| Binary | Fungsi |
|---|---|
| `gno` | toolchain bahasa (fmt, lint, test, run, mod init) |
| `gnokey` | manajemen key, kirim transaksi, query |
| `gnodev` | devnet lokal + hot reload + web UI (gnoweb) di http://localhost:8888 |

Instalasi (tanpa Go, binary precompiled):
```sh
curl -fsSL https://raw.githubusercontent.com/gnolang/gno/master/misc/install.sh | sh -s -- --version v1.8.1
# binary di $HOME/.gno/bin
```

### 2.3 Deploy ke testnet Onyx

- Network: **Onyx**, chain ID `onyx-1`, RPC `https://rpc.onyx.testnets.gno.land:443` (alias `https://rpc.latest.testnets.gno.land:443`).
- Faucet: https://faucet.gno.land (pilih Onyx; rate-limited per alamat; satu request cukup untuk deploy + tes).
- Namespace: `gno.land/r/<alamat-g1-kamu>/...` — **tanpa registrasi**, hanya pemilik alamat itu yang bisa deploy di bawahnya. Namespace bernama butuh registrasi on-chain dulu.
- Deploy:
```sh
gnokey add <nama-key>          # catat mnemonic 24 kata; key dev-only, jangan pakai ulang untuk dana nyata
gnokey maketx addpkg \
  -pkgpath "gno.land/r/<g1-addr>/<realm>" -pkgdir . \
  -gas-fee 5000ugnot -gas-wanted 5000000 \
  -chainid onyx-1 -remote https://rpc.onyx.testnets.gno.land:443 <nama-key>
```
- Biaya: gas floor 1 ugnot / 1000 gas; **storage deposit 100 ugnot per byte** code+state yang ditambahkan (deploy contoh counter ~3187 byte → ~318.700 ugnot ≈ 0,32 GNOT). Flag `-max-deposit` untuk membatasi deposit.
- Package aktif beberapa detik setelah `addpkg`; bila `call` gagal, tunggu + retry. Status approval: https://gpas.latest.testnets.gno.land. CLA saat ini OFF di semua network.
- Testnet di-upgrade in-place per rilis; realm yang terdeploy **tetap hidup** antar rilis.
- Panggil fungsi:
```sh
gnokey maketx call -pkgpath "gno.land/r/<g1-addr>/<realm>" -func "Increment" \
  -gas-fee 2000ugnot -gas-wanted 2000000 \
  -chainid onyx-1 -remote https://rpc.onyx.testnets.gno.land:443 <nama-key>
```
- Hasil deploy bisa dibuka di `https://onyx.testnets.gno.land/r/<g1-addr>/<realm>` — tab Content (Render), Source, Actions (form untuk tiap fungsi crossing; bisa juga via wallet Adena).

### 2.4 Kompetitor yang sudah deploy di Onyx (ditemukan via search — JANGAN ditiru)

| Realm | Apa | Catatan |
|---|---|---|
| `questboard` (g10d...) | papan quest | menyebut eksplisit "Built for the Gnome Tavern hackathon ($40,000 pool, deadline 2026-12-18)" |
| `oracleboard` (fatelez) | prediction market biner | toolchain v1.8.1; accounting-only (tanpa custody koin) |
| `yulecircle/v2` (g15w...) | Secret Santa | toolchain v1.8.0; deposit ugnot + 3 deadline |
| `gnotab` (g1qg...) | Splitwise-style expense ledger | toolchain v1.8.0; "Tavern Tab" |

**Hindari:** prediction market, Secret Santa, expense splitting, quest board — sudah ada yang membangunnya.

### 2.5 Spike yang wajib dikerjakan di awal build (belum terjawab)

1. **Aliran koin masuk realm** — API persis untuk mengirim GNOT ke realm saat `call` (flag `-send` + `std.GetOrigSend()`?) dan cara realm membayar keluar. Dibutuhkan ketiga ide di bawah. Verifikasi dengan realm tes kecil.
2. **Frontend web ↔ realm** — query baca via RPC ABCI (`/vm/qrender`, `/vm/qeval`, `/vm/qfile`) dari JavaScript statis (GitHub Pages, pola TailTerminal) + tulis via wallet Adena. Fallback bila gagal: UI bawaan gnoweb (Render + tab Actions) sudah cukup untuk demo.
3. **Jumlah faucet Onyx** — minta faucet sekali, cek saldo; menentukan ukuran pool untuk Ide 2.

---

## 3. Tiga ide proyek

Semua: 1 realm Gno + test + README + video demo + (bonus) frontend statis. Estimasi untuk kerja **paruh waktu** (Delphi s.d. 11 Des + Polyester harian + konten X tetap jalan).

### Ide 1 — "Tavern Bounties" (papan micro-task dengan escrow) ⭐ ambisius

**Apa yang dibangun:** realm papan bounty kecil — siapa pun memposting tugas dengan hadiah GNOT yang **dikunci di escrow realm**; pengguna lain mengklaim dengan bukti (teks/URL); poster menyetujui → hadiah cair ke pengklaim; bila tidak diklaim sampai deadline → poster bisa refund.

**Fitur inti:**
- `CreateBounty(title, description, reward, deadline)` — mengunci reward saat posting.
- `ClaimBounty(id, proof)` — satu pengklaim per bounty, bukti tercatat on-chain.
- `ApproveClaim(id)` — poster menyetujui → reward pindah ke pengklaim.
- `CancelBounty(id)` — refund ke poster bila belum diklaim melewati deadline.
- `Render()` — daftar bounty terbuka/selesai + status; leaderboard alamat dengan bounty terbanyak diselesaikan.

**Kenapa cocok:** satu-satunya ide dengan **custody koin nyata** (bukan accounting) — sinyal terkuat untuk bobot teknis 40%. Berguna nyata untuk sesama builder hackathon. Frontend papan (board) adalah kekuatan Crisye (pola TailTerminal).

**Risiko terbesar:** scope creep (sengketa, klaim ganda, klaim parsial) + bug state machine escrow. Mitigasi: v1 ketat — satu pengklaim, satu approver (poster), refund hanya via deadline; tiap transisi ditutup test (`_test.gno`).

**Estimasi:** ~400–600 baris Gno + test + frontend. Sedang.

### Ide 2 — "Drip Tavern" (faucet gamified + streak leaderboard) ⭐ paling aman

**Apa yang dibangun:** realm memegang pool test GNOT (didanai sekali oleh deployer dari faucet resmi); alamat mana pun bisa `Claim` **sekali per hari** (cooldown on-chain), jumlah kecil (0,1 GNOT); klaim hari berurutan membangun **streak**; frontend menampilkan kalender streak + leaderboard (streak terpanjang, total klaim).

**Fitur inti:**
- `Claim()` — cooldown 24 jam per alamat; streak naik bila klaim hari berurutan, reset bila bolong.
- `Fund()` — siapa pun bisa menambah pool.
- `Render()` + frontend — saldo pool, kalender streak, top 10 streak.
- Klaim kecil + pool cap dinyatakan jujur di UI.

**Kenapa cocok:** paling sederhana + paling gampang didemo (klik claim → streak +1 → leaderboard berubah); **benar-benar berguna** di testnet (semua builder butuh test GNOT); kepastian selesai tertinggi; kalender streak adalah zona nyaman Crisye (sudah membangun kalender P&L di TailTerminal).

**Risiko terbesar:** (a) **dana pool** — jumlah faucet Onyx per alamat belum diketahui (spike #3); mitigasi: klaim kecil 0,1 GNOT, `Fund()` terbuka, cap pool di UI. (b) Juri bisa menganggap "faucet" kurang kreatif — mitigasi: lapisan streak/quest + UI rapi, bukan faucet polos.

**Estimasi:** ~200–300 baris Gno + test + frontend. Kecil.

### Ide 3 — "Tavern Raffle" (lotre on-chain)

**Apa yang dibangun:** ronde raffle berulang — pemain beli tiket (mis. 1 GNOT/tiket); saat ronde tutup (deadline atau cap tiket), satu pemenang diundi dan mengambil seluruh pot; riwayat ronde/pemenang tercatat on-chain.

**Fitur inti:**
- `BuyTicket(round)` — bayar 1 GNOT, dapat nomor tiket.
- `DrawWinner(round)` — setelah deadline, pemenang = tiket[blockHeight % jumlahTiket] (atau hash block height + ronde).
- `ClaimPrize(round)` — pemenang mengambil pot.
- `Render()` — pot berjalan, hitung mundur, riwayat pemenang.

**Kenapa cocok:** aliran koin nyata, tema tavern paling kental, demo gampang dengan 2–3 akun tes sendiri, state machine sederhana.

**Risiko terbesar:** **randomness lemah** — block height bisa diprediksi/dimanipulasi; wajib dinyatakan jujur sebagai mainan testnet, bukan randomness aman. Butuh pemain agar menarik — mitigasi: ronde demo didanai sendiri dengan akun-akun tes. Framing "lotre" juga harus hati-hati: tekankan testnet/play-money.

**Estimasi:** ~250–350 baris Gno + test + frontend. Kecil–sedang.

### Rekomendasi urutan

1. **Ide 2 (Drip Tavern) — pilihan utama.** Jalur paling aman ke salah satu dari 14 Builder Award $500: scope terkecil, kepastian selesai tertinggi, berguna nyata, demo seketika. Kelemahan kreativitas ditutup lapisan streak + UI.
2. **Ide 1 (Tavern Bounties) — alternatif ambisius.** Skor teknis tertinggi bila scope disiplin terjaga; pilih ini bila Crisye mau taruhan lebih besar dan siap potong fitur.
3. **Ide 3 (Tavern Raffle) — cadangan.** Simpel dan fun, tapi randomness lemah + butuh pemain.

### Jadwal kerja yang disarankan (paruh waktu)

| Hari | Kerja |
|---|---|
| 8–9 Des | Spike 1–3 (aliran koin, query frontend, jumlah faucet) + pilih ide final |
| 10–11 Des | Realm inti + test (Delphi masih jalan — porsi kecil) |
| 12–14 Des | Frontend + polish Render + deploy Onyx + uji end-to-end |
| 15–16 Des | README + video demo + submit DoraHacks |
| 17 Des | Buffer |
| 18 Des 08:00 WIB | **Deadline (jangan mepet)** |

---

## 4. Toolchain & skeleton repo — status

### 4.1 Terpasang & terverifikasi di VM ini (7 Des ~19:05 WIB)

| Item | Status |
|---|---|
| `gno` v1.8.1 (`~/.gno/bin/gno`) | ✅ `gno version: v1.8.1` |
| `gnokey` v1.8.1 | ✅ `gnokey version: v1.8.1` |
| `gnodev` v1.8.1 | ✅ smoke test OK — web UI http://localhost:8888 jalan, node ready 3,2 dtk, halaman realm `/r/demo/counter` ter-render |
| `gnoweb` standalone | ❌ unduhan 403 saat install — **tidak dibutuhkan** (`gnodev` sudah menyajikan gnoweb) |
| `GNOROOT` | ✅ `~/workspace/gnome-tavern/gnoroot` (source v1.8.1, 146 MB; tarball 52 MB disimpan) |
| Go | ❌ tidak terpasang — **tidak dibutuhkan** (binary precompiled) |
| `gno fmt / lint / test` | ✅ lolos pada realm counter resmi (2/2 test PASS) |
| Proses sisa | ✅ tidak ada — `gnodev` sudah dimatikan, port 8888/26657 bebas |

### 4.2 Skeleton repo

`~/workspace/gnome-tavern/` — lihat [README.md](README.md). Berisi: GROUNDWORK.md ini, README, tarball + source Gno v1.8.1, dan `realm/counter/` (realm contoh resmi — verifikasi toolchain, BUKAN proyek lomba).

### 4.3 Yang BELUM dilakukan (sesuai perintah)

- ❌ Daftar di DoraHacks — jangan sebelum proyek siap.
- ❌ Submit apa pun.
- ❌ Hubungi penyelenggara.
- ❌ Buat key `gnokey` / minta faucet — butuh keputusan ide dulu + key testnet baru (nanti, saat build).
- ❌ Pilih ide final — menunggu Crisye.

### 4.4 Catatan operasional

- Egress VM terikat sesi (lihat AGENTS.md): bila toolchain perlu diunduh ulang, lakukan dari sesi yang sama dengan pemakaian berikutnya. Binary yang sudah terpasang di `~/.gno/bin` dan source di `~/workspace/gnome-tavern/gnoroot` **persisten** (home tidak hilang saat restart).
- Jangan pakai `pkill -f gnodev` dari shell yang perintahnya sendiri mengandung kata "gnodev" (membunuh shell sendiri) — matikan via PID/port.
- Memori VM ketat saat smoke test (~850 MB bebas dari 8 GB) — `gnodev` jalan normal, tapi jangan menjalankan build berat bersamaan.
