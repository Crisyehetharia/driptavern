/* Drip Tavern — frontend UI + Adena wallet.
 * No build step, no npm dependencies. Chain state comes only from
 * window.DripGno (vm/qrender + vm/qeval_json on the Onyx RPC); Claim/Fund
 * go through the Adena extension (window.adena.DoContract, MsgCall).
 * Testnet only (chain onyx-1). Never mainnet.
 */
(function () {
  'use strict';

  var G = window.DripGno;
  var REFRESH_MS = 30000;

  var state = {
    address: null,
    realm: null,
    user: null,
    busy: false,
    lastClaims: null,
  };

  function $(id) { return document.getElementById(id); }

  function shortAddr(a) {
    return a ? a.slice(0, 6) + '...' + a.slice(-4) : '';
  }

  function setStatus(msg, isError) {
    var el = $('status');
    el.textContent = msg;
    el.className = 'status' + (isError ? ' error' : '');
    el.style.display = msg ? 'block' : 'none';
  }

  function setBusy(b, note) {
    state.busy = b;
    if ($('claimBtn')) $('claimBtn').disabled = b;
    if ($('fundBtn')) $('fundBtn').disabled = b;
    if (note) setStatus(note, false);
  }

  function renderRealm() {
    var r = state.realm;
    if (!r) return;
    $('poolBalance').textContent = G.formatGNOT(r.poolBalance) + ' GNOT';
    $('poolFunded').textContent = G.formatGNOT(r.poolFunded) + ' GNOT';
    $('totalClaims').textContent = String(r.totalClaims);
    $('claimsLeft').textContent = Math.floor(r.poolBalance / G.CLAIM_AMOUNT_UGNOT).toLocaleString('en-US');
    $('lastUpdated').textContent = 'Updated ' + new Date().toLocaleTimeString();
    var body = $('leaderboardBody');
    body.innerHTML = '';
    if (!r.top || r.top.length === 0) {
      $('leaderboardEmpty').style.display = 'block';
    } else {
      $('leaderboardEmpty').style.display = 'none';
      r.top.forEach(function (e) {
        var tr = document.createElement('tr');
        if (state.address && e.addr === state.address) tr.className = 'me';
        [e.rank, e.addr, e.streak, e.total].forEach(function (v, i) {
          var td = document.createElement('td');
          td.textContent = i === 1 ? shortAddr(v) : String(v);
          if (i === 1) td.title = v;
          tr.appendChild(td);
        });
        body.appendChild(tr);
      });
    }
    state.lastClaims = r.totalClaims;
  }

  function renderUser() {
    var u = state.user;
    var addr = state.address;
    $('accountBox').style.display = addr ? 'block' : 'none';
    $('connectBox').style.display = addr ? 'none' : 'block';
    if (!addr) return;
    $('userAddress').textContent = shortAddr(addr);
    $('userAddress').title = addr;
    if (!u) return;
    $('userStreak').textContent = String(u.streak);
    $('userTotal').textContent = String(u.total);
    var claimBtn = $('claimBtn');
    var note = $('claimNote');
    if (u.canClaim) {
      claimBtn.disabled = false;
      claimBtn.textContent = 'Claim 0.1 GNOT';
      note.textContent = 'You can claim today. Come back tomorrow to grow your streak.';
    } else {
      claimBtn.disabled = true;
      claimBtn.textContent = 'Claimed today';
      note.textContent = u.streak > 0
        ? 'Already claimed today — come back tomorrow to keep your streak alive.'
        : 'The pool is empty or you already claimed today.';
    }
  }

  async function refreshRealm() {
    try {
      state.realm = await G.getRealmState();
      renderRealm();
    } catch (e) {
      setStatus('Could not load realm state: ' + e.message, true);
    }
  }

  async function refreshUser() {
    if (!state.address) return;
    try {
      state.user = await G.getUserState(state.address);
      renderUser();
    } catch (e) {
      setStatus('Could not load your claim status: ' + e.message, true);
    }
  }

  async function refreshAll() {
    await refreshRealm();
    await refreshUser();
  }

  function adena() {
    if (typeof window.adena === 'undefined') {
      setStatus('Adena wallet not found. Install the Adena extension, then reload this page.', true);
      return null;
    }
    return window.adena;
  }

  async function ensureOnyxNetwork(wallet) {
    try {
      var net = await wallet.GetNetwork();
      if (net && net.status === 'success' && net.data && net.data.chainId === G.CHAIN_ID) return true;
    } catch (e) { /* fall through */ }
    try {
      var sw = await wallet.SwitchNetwork({ chainId: G.CHAIN_ID });
      if (sw && sw.status === 'success') return true;
    } catch (e) { /* fall through to AddNetwork */ }
    try {
      await wallet.AddNetwork({
        chainId: G.CHAIN_ID,
        chainName: 'Gno Onyx Testnet',
        rpcUrl: G.RPC_URL,
      });
      var sw2 = await wallet.SwitchNetwork({ chainId: G.CHAIN_ID });
      return !!(sw2 && sw2.status === 'success');
    } catch (e) {
      return false;
    }
  }

  async function connect() {
    var wallet = adena();
    if (!wallet) return;
    setBusy(true, 'Connecting to Adena…');
    try {
      var est = await wallet.AddEstablish('Drip Tavern');
      if (!est || est.status !== 'success') {
        setStatus('Connection rejected or failed: ' + (est && est.message ? est.message : 'unknown'), true);
        return;
      }
      var ok = await ensureOnyxNetwork(wallet);
      if (!ok) {
        setStatus('Please switch Adena to the Onyx testnet (chain onyx-1) and try again.', true);
        return;
      }
      var acc = await wallet.GetAccount();
      if (!acc || acc.status !== 'success' || !acc.data || !acc.data.address) {
        setStatus('Could not read your Adena account: ' + (acc && acc.message ? acc.message : 'unknown'), true);
        return;
      }
      state.address = acc.data.address;
      setStatus('Connected as ' + shortAddr(state.address) + ' on Onyx testnet.', false);
      await refreshUser();
      renderUser();
      try {
        wallet.On('changedAccount', function () {
          state.address = null;
          state.user = null;
          renderUser();
          setStatus('Account changed — please reconnect.', false);
        });
        wallet.On('changedNetwork', function () { refreshAll(); });
      } catch (e) { /* older Adena without On() — ignore */ }
    } catch (e) {
      setStatus('Connection failed: ' + e.message, true);
    } finally {
      setBusy(false);
    }
  }

  function showTx(hash, label) {
    $('txLabel').textContent = label || 'Transaction:';
    var a = $('txLink');
    a.href = G.txUrl(hash);
    a.textContent = String(hash);
    $('txBox').style.display = 'block';
  }

  async function waitForClaimsChange(prevTotal) {
    for (var i = 0; i < 20; i++) {
      await new Promise(function (r) { setTimeout(r, 3000); });
      try {
        var r = await G.getRealmState();
        if (r.totalClaims !== prevTotal) {
          state.realm = r;
          renderRealm();
          return true;
        }
      } catch (e) { /* keep waiting */ }
    }
    return false;
  }

  async function claim() {
    var wallet = adena();
    if (!wallet || !state.address || state.busy) return;
    setBusy(true, 'Sending Claim… confirm in Adena.');
    try {
      var prevTotal = state.realm ? state.realm.totalClaims : null;
      var res = await wallet.DoContract({
        messages: [G.makeClaimMessage(state.address)],
        gasFee: G.GAS_FEE,
        gasWanted: G.GAS_WANTED,
        memo: 'Drip Tavern daily claim',
      });
      if (!res || res.status !== 'success' || res.code !== 0) {
        setStatus('Claim failed: ' + (res && res.message ? res.message : 'wallet rejected the transaction'), true);
        return;
      }
      var hash = res.data && res.data.hash;
      if (hash) showTx(hash, 'Claim sent — transaction:');
      setStatus('Claim broadcast. Waiting for confirmation…', false);
      var changed = prevTotal === null ? false : await waitForClaimsChange(prevTotal);
      await refreshAll();
      if (changed) {
        setStatus('Claim confirmed! Your streak is now ' + (state.user ? state.user.streak : '?') + '.', false);
      } else {
        setStatus('Claim broadcast — if it does not appear shortly, check the transaction link above.', false);
      }
    } catch (e) {
      setStatus('Claim failed: ' + e.message, true);
    } finally {
      setBusy(false);
      renderUser();
    }
  }

  async function fund() {
    var wallet = adena();
    if (!wallet || !state.address || state.busy) return;
    var gnot = parseFloat($('fundAmount').value.trim());
    if (!isFinite(gnot) || gnot <= 0) {
      setStatus('Enter a Fund amount in GNOT greater than 0.', true);
      return;
    }
    var ugnot = Math.round(gnot * 1000000);
    if (ugnot <= 0) {
      setStatus('Amount is too small.', true);
      return;
    }
    setBusy(true, 'Sending Fund… confirm in Adena.');
    try {
      var res = await wallet.DoContract({
        messages: [G.makeFundMessage(state.address, ugnot)],
        gasFee: G.GAS_FEE,
        gasWanted: G.GAS_WANTED,
        memo: 'Drip Tavern fund pool',
      });
      if (!res || res.status !== 'success' || res.code !== 0) {
        setStatus('Fund failed: ' + (res && res.message ? res.message : 'wallet rejected the transaction'), true);
        return;
      }
      var hash = res.data && res.data.hash;
      if (hash) showTx(hash, 'Fund sent — transaction:');
      setStatus('Fund broadcast. Refreshing pool…', false);
      await new Promise(function (r) { setTimeout(r, 5000); });
      await refreshAll();
      setStatus('Fund complete — thank you for topping up the pool!', false);
    } catch (e) {
      setStatus('Fund failed: ' + e.message, true);
    } finally {
      setBusy(false);
    }
  }

  function init() {
    $('realmLink').href = G.REALM_URL;
    $('faucetLink').href = G.FAUCET_URL;
    $('connectBtn').addEventListener('click', connect);
    $('claimBtn').addEventListener('click', claim);
    $('fundBtn').addEventListener('click', fund);
    $('refreshBtn').addEventListener('click', function () { refreshAll(); });
    refreshAll();
    setInterval(function () { refreshRealm(); }, REFRESH_MS);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
