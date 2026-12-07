/* Drip Tavern — Gno RPC client (browser + node).
 *
 * Reads the live realm on Onyx testnet via vm/qrender and vm/qeval_json.
 *
 * qeval decoding rules (verified live 7 Dec 2026, before/after the first
 * real Claim at height 1690562):
 *  - int64 (T.value "1024"): value is field N, base64 of 8-byte
 *    little-endian int64; N absent means 0. (T.value "1024" itself is a
 *    constant artifact, not the result.)
 *  - bool (T.value "4"): value is the LOW BYTE of field N (1 = true,
 *    0 = false); N absent means false (the amino JSON encoder omits a
 *    zero-valued N). Upper bytes of N are stale VM data — ignore them.
 *  - A failed query still returns HTTP 200 — always check
 *    ResponseBase.Error, never the HTTP status.
 *  - Address args in qeval must be string literals: CanClaim("g1...").
 *    Bare g1... literals fail with "name ... not declared".
 */
(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  } else {
    root.DripGno = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var RPC_URL = 'https://rpc.onyx.testnets.gno.land:443';
  var CHAIN_ID = 'onyx-1';
  var PKG_PATH = 'gno.land/r/g1etkca9cx9dzzv2088e5r4auj3fw0pjlprl2lle/driptavern';
  var REALM_URL = 'https://gnoweb.onyx.testnets.gno.land/r/g1etkca9cx9dzzv2088e5r4auj3fw0pjlprl2lle/driptavern';
  var FAUCET_URL = 'https://faucet.gno.land';
  var CLAIM_AMOUNT_UGNOT = 100000; // 0.1 GNOT
  var GAS_FEE = 10000; // ugnot — matches the live Fund/Claim txs on Onyx
  var GAS_WANTED = 4000000; // Claim uses ~3.13M gas (measured live)

  function b64encode(str) {
    if (typeof Buffer !== 'undefined') return Buffer.from(str, 'utf8').toString('base64');
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function b64decode(b64) {
    if (typeof Buffer !== 'undefined') return Buffer.from(b64, 'base64');
    var bin = atob(b64);
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  function b64ToUtf8(b64) {
    var bytes = b64decode(b64);
    if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('utf8');
    return new TextDecoder().decode(bytes);
  }

  function decodeInt64LE(bytes) {
    var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return Number(view.getBigInt64(0, true));
  }

  async function abciQuery(path, data, timeoutMs) {
    var url = RPC_URL + '/abci_query?path=' + encodeURIComponent('"' + path + '"') +
      '&data=' + encodeURIComponent(b64encode(data));
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, timeoutMs || 25000) : null;
    var res;
    try {
      res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
    } finally {
      if (timer) clearTimeout(timer);
    }
    if (!res.ok) throw new Error('RPC HTTP ' + res.status);
    var json = await res.json();
    var base = json && json.result && json.result.response && json.result.response.ResponseBase;
    if (!base) throw new Error('Unexpected RPC response');
    if (base.Error) throw new Error('VM error: ' + (base.Error.value || 'unknown'));
    if (base.Data == null) throw new Error('Empty RPC response');
    return base.Data;
  }

  async function qrender() {
    var data = await abciQuery('vm/qrender', PKG_PATH + ':');
    return b64ToUtf8(data);
  }

  // Returns { kind: 'int64' | 'bool' | 'other', value, raw }.
  async function qeval(expr) {
    var data = await abciQuery('vm/qeval_json', expr);
    var inner = JSON.parse(b64ToUtf8(data));
    var res = (inner.results && inner.results[0]) || {};
    var t = res.T || {};
    var kind = t.value;
    if (kind === '1024') {
      return { kind: 'int64', value: res.N ? decodeInt64LE(b64decode(res.N)) : 0, raw: res };
    }
    if (kind === '4') {
      return { kind: 'bool', value: res.N ? b64decode(res.N)[0] === 1 : false, raw: res };
    }
    return { kind: 'other', value: null, raw: res };
  }

  function parseRender(md) {
    var out = { pool: null, totalFunded: null, totalClaims: null, top: [] };
    var m;
    if ((m = md.match(/- \*\*Pool:\*\* ([\d.]+) GNOT/))) out.pool = m[1];
    if ((m = md.match(/- \*\*Total funded:\*\* ([\d.]+) GNOT/))) out.totalFunded = m[1];
    if ((m = md.match(/- \*\*Total claims:\*\* (\d+)/))) out.totalClaims = parseInt(m[1], 10);
    var rowRe = /^\| (\d+) \| (g1[0-9a-z]+) \| (\d+) \| (\d+) \|$/gm;
    var r;
    while ((r = rowRe.exec(md)) !== null) {
      out.top.push({
        rank: parseInt(r[1], 10),
        addr: r[2],
        streak: parseInt(r[3], 10),
        total: parseInt(r[4], 10),
      });
    }
    return out;
  }

  function formatGNOT(ugnot) {
    var whole = Math.floor(ugnot / 1000000);
    var frac = String(ugnot % 1000000).padStart(6, '0');
    return whole + '.' + frac;
  }

  async function getRealmState() {
    var results = await Promise.all([
      qeval(PKG_PATH + '.PoolBalance()'),
      qeval(PKG_PATH + '.PoolFunded()'),
      qeval(PKG_PATH + '.TotalClaims()'),
      qeval(PKG_PATH + '.Today()'),
      qrender(),
    ]);
    var render = parseRender(results[4]);
    return {
      poolBalance: results[0].value,
      poolFunded: results[1].value,
      totalClaims: results[2].value,
      today: results[3].value,
      render: render,
      top: render.top,
    };
  }

  async function getUserState(address) {
    var results = await Promise.all([
      qeval(PKG_PATH + '.StreakOf("' + address + '")'),
      qeval(PKG_PATH + '.TotalOf("' + address + '")'),
      qeval(PKG_PATH + '.CanClaim("' + address + '")'),
    ]);
    return { streak: results[0].value, total: results[1].value, canClaim: results[2].value };
  }

  // Adena DoContract message for Claim (MsgCall, /vm.m_call).
  // Field names are lowercase per @gnolang/gno-js-client 4.0.0 (MsgCall:
  // caller, send, max_deposit, pkg_path, func, args). An empty max_deposit
  // falls back to the chain default deposit (keeper.go processStorageDeposit),
  // exactly like gnokey's default — that is how the live Fund/Claim txs ran.
  function makeClaimMessage(caller) {
    return {
      type: '/vm.m_call',
      value: {
        caller: caller,
        send: '',
        max_deposit: '',
        pkg_path: PKG_PATH,
        func: 'Claim',
        args: [],
      },
    };
  }

  function makeFundMessage(caller, amountUgnot) {
    return {
      type: '/vm.m_call',
      value: {
        caller: caller,
        send: String(amountUgnot) + 'ugnot',
        max_deposit: '',
        pkg_path: PKG_PATH,
        func: 'Fund',
        args: [],
      },
    };
  }

  // Tendermint /tx endpoint. Accepts a 64-hex hash or a base64 hash
  // (Adena and gnokey report hashes in base64).
  function txUrl(hash) {
    var h = String(hash || '').trim();
    if (/^[0-9a-fA-F]{64}$/.test(h)) return RPC_URL + '/tx?hash=0x' + h.toLowerCase();
    try {
      var bytes = b64decode(h);
      if (bytes.length === 32) {
        var hex = '';
        for (var i = 0; i < bytes.length; i++) hex += bytes[i].toString(16).padStart(2, '0');
        return RPC_URL + '/tx?hash=0x' + hex;
      }
    } catch (e) { /* fall through */ }
    return RPC_URL + '/tx?hash=0x' + h;
  }

  return {
    RPC_URL: RPC_URL,
    CHAIN_ID: CHAIN_ID,
    PKG_PATH: PKG_PATH,
    REALM_URL: REALM_URL,
    FAUCET_URL: FAUCET_URL,
    CLAIM_AMOUNT_UGNOT: CLAIM_AMOUNT_UGNOT,
    GAS_FEE: GAS_FEE,
    GAS_WANTED: GAS_WANTED,
    qrender: qrender,
    qeval: qeval,
    parseRender: parseRender,
    formatGNOT: formatGNOT,
    getRealmState: getRealmState,
    getUserState: getUserState,
    makeClaimMessage: makeClaimMessage,
    makeFundMessage: makeFundMessage,
    txUrl: txUrl,
  };
});
